# New-post newsletter emails

Publishing a post in Sanity calls `/api/public/sanity-post-published`. That route emails every
subscriber through a Resend broadcast, once per post. `newsletter_post_sends` records which posts
have been handled, so later edits send nothing.

The welcome email sent at sign-up also goes through Resend. Lovable's email service and the
`notify.wanderinglens.in` sending domain are not used.

## Setup

Do these in order. The webhook comes last because it turns sending on.

1. **Resend domain.** Add `news.wanderinglens.in` in Resend, add the DNS records it shows at your
   DNS host, and wait until the domain is verified.
2. **Resend segment and key.** Create a segment named "Newsletter" and copy its ID. Create an API
   key with full access; a sending-only key cannot manage contacts.
3. **Database.** Run `supabase/migrations/20261216064500_newsletter_post_notifications.sql` in
   Lovable's SQL editor. Lovable does not run migrations that arrive through Git. If you published
   a post after 2026-12-16, add its ID to the list in that file first.
4. **Secrets.** In Lovable, add `RESEND_API_KEY`, `RESEND_SEGMENT_ID` and `SANITY_WEBHOOK_SECRET`
   (a long random string, for example from `openssl rand -hex 32`).
5. **Publish** the site from Lovable.
6. **Sanity webhook.** In sanity.io/manage, open the project, then API, then Webhooks, and create:
   - URL: `https://wanderinglens.in/api/public/sanity-post-published`
   - Dataset: `production`
   - Trigger on: Create and Update
   - Filter: `_type == "post" && defined(slug.current)`
   - Projection: `{_id}`
   - HTTP method: POST
   - Drafts and versions: off
   - Secret: the same value as `SANITY_WEBHOOK_SECRET`

## If an email did not go out

Check the webhook's attempt log in Sanity and the site logs in Lovable. After fixing the cause,
wait two minutes, then make any small edit to the post and publish it again.
