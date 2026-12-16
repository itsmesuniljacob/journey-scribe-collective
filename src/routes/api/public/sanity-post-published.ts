import { createFileRoute } from "@tanstack/react-router";
import { isValidSanitySignature, SANITY_SIGNATURE_HEADER } from "@/lib/newsletter/sanity-signature";

// Called by a Sanity webhook when a post is published. See docs/newsletter.md.
// Sanity retries on 5xx and gives up on 4xx.

export const Route = createFileRoute("/api/public/sanity-post-published")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env.SANITY_WEBHOOK_SECRET;
        if (!secret) {
          console.error("[newsletter] SANITY_WEBHOOK_SECRET is not configured");
          return Response.json({ error: "Server configuration error" }, { status: 500 });
        }

        const rawBody = await request.text();
        const signature = request.headers.get(SANITY_SIGNATURE_HEADER);
        if (!(await isValidSanitySignature(rawBody, signature, secret))) {
          return Response.json({ error: "Invalid signature" }, { status: 401 });
        }

        let postId: unknown;
        try {
          postId = JSON.parse(rawBody)?._id;
        } catch {
          // Handled below.
        }
        if (typeof postId !== "string" || !postId) {
          return Response.json({ error: "Missing _id" }, { status: 400 });
        }

        try {
          const { notifySubscribersOfPost } = await import("@/lib/newsletter/notify-post");
          const result = await notifySubscribersOfPost(postId);
          return Response.json({ result }, { status: result === "busy" ? 503 : 200 });
        } catch (error) {
          console.error("[newsletter] post notification failed", error);
          return Response.json({ error: "Notification failed" }, { status: 500 });
        }
      },
    },
  },
});
