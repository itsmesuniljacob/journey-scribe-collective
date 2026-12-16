import * as React from "react";
import { render } from "@react-email/render";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { NewPostEmail } from "@/lib/email-templates/new-post";
import { sanityClient, urlFor } from "@/lib/sanity";
import { addContact, createBroadcastDraft, ResendError, sendBroadcastOnce } from "./resend";

// Server-only.

const SITE_URL = "https://wanderinglens.in";

// Sanity gives up on a webhook call after 30s, so stop copying contacts well before that.
const SYNC_BUDGET_MS = 15_000;
// A claim older than this belongs to a run that died.
const CLAIM_TTL_MS = 120_000;

interface PublishedPost {
  title: string;
  slug: string;
  excerpt?: string;
  coverImage?: { asset?: { _ref?: string } };
  coverImageUrl?: string;
}

export type NotifyResult = "sent" | "already_sent" | "not_published" | "busy";

/** Emails all subscribers about a post, at most once per post. Throws if it should be retried. */
export async function notifySubscribersOfPost(postId: string): Promise<NotifyResult> {
  // Read the post from Sanity rather than trusting the webhook body.
  const post = await sanityClient.fetch<PublishedPost | null>(
    `*[_type == "post" && _id == $id && defined(slug.current) && defined(title)][0]{
      title, "slug": slug.current, excerpt, coverImage, coverImageUrl
    }`,
    { id: postId },
  );
  if (!post) return "not_published";

  const claim = await claimPost(postId);
  if (claim === "already_sent" || claim === "busy") return claim;

  try {
    await syncPendingSubscribers();

    let broadcastId = claim.broadcastId;
    if (!broadcastId) {
      broadcastId = await createDraft(post);
      // Saved before sending, so a retry reuses this broadcast instead of making a second one.
      await updateSend(postId, { broadcast_id: broadcastId });
    }
    await sendBroadcastOnce(broadcastId);
  } catch (error) {
    await updateSend(postId, { claimed_at: new Date(0).toISOString() }).catch((e) =>
      console.error("[newsletter] could not release claim", e),
    );
    throw error;
  }

  await updateSend(postId, { sent_at: new Date().toISOString() });
  return "sent";
}

async function claimPost(
  postId: string,
): Promise<"already_sent" | "busy" | { broadcastId: string | null }> {
  const { error: insertError } = await supabaseAdmin
    .from("newsletter_post_sends")
    .insert({ post_id: postId });
  if (!insertError) return { broadcastId: null };
  if (insertError.code !== "23505") throw new Error(insertError.message);

  const { data: row, error } = await supabaseAdmin
    .from("newsletter_post_sends")
    .select("claimed_at, broadcast_id, sent_at")
    .eq("post_id", postId)
    .single();
  if (error) throw new Error(error.message);
  if (row.sent_at) return "already_sent";
  if (Date.now() - Date.parse(row.claimed_at) < CLAIM_TTL_MS) return "busy";

  // Matching on the old claimed_at lets only one of several retries win.
  const { data: won, error: updateError } = await supabaseAdmin
    .from("newsletter_post_sends")
    .update({ claimed_at: new Date().toISOString() })
    .eq("post_id", postId)
    .eq("claimed_at", row.claimed_at)
    .is("sent_at", null)
    .select("broadcast_id");
  if (updateError) throw new Error(updateError.message);
  return won.length ? { broadcastId: won[0].broadcast_id } : "busy";
}

async function updateSend(
  postId: string,
  values: { claimed_at?: string; broadcast_id?: string; sent_at?: string },
): Promise<void> {
  const { error } = await supabaseAdmin
    .from("newsletter_post_sends")
    .update(values)
    .eq("post_id", postId);
  if (error) throw new Error(error.message);
}

/** Copies subscribers who are not in Resend yet, such as those from before it was set up. */
async function syncPendingSubscribers(): Promise<void> {
  const deadline = Date.now() + SYNC_BUDGET_MS;
  const { data, error } = await supabaseAdmin
    .from("newsletter_subscribers")
    .select("email")
    .is("resend_synced_at", null)
    .order("created_at");
  if (error) throw new Error(error.message);

  for (const { email } of data) {
    if (Date.now() > deadline) throw new Error("Subscriber sync unfinished; continuing on retry");
    try {
      await addContact(email);
    } catch (e) {
      // One address Resend rejects must not stop everyone else's email.
      if (e instanceof ResendError && (e.status === 400 || e.status === 422)) {
        console.error("[newsletter] Resend rejected a subscriber", e.message);
        continue;
      }
      throw e;
    }
    await markSubscriberSynced(email);
  }
}

export async function markSubscriberSynced(email: string): Promise<void> {
  const { error } = await supabaseAdmin
    .from("newsletter_subscribers")
    .update({ resend_synced_at: new Date().toISOString() })
    .eq("email", email);
  if (error) throw new Error(error.message);
}

async function createDraft(post: PublishedPost): Promise<string> {
  const image = post.coverImage?.asset?._ref
    ? urlFor(post.coverImage as Parameters<typeof urlFor>[0])
        .width(1120)
        .height(747)
        .fit("crop")
        .format("jpg")
        .quality(80)
        .url()
    : post.coverImageUrl;
  const element = React.createElement(NewPostEmail, {
    title: post.title,
    excerpt: post.excerpt,
    image,
    url: `${SITE_URL}/blog/${encodeURIComponent(post.slug)}`,
  });
  return createBroadcastDraft({
    name: `New post: ${post.title}`,
    subject: post.title,
    html: await render(element),
    text: await render(element, { plainText: true }),
  });
}
