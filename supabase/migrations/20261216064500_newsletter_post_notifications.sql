-- New-post newsletter emails. Safe to run more than once.

-- Fix sign-up: 20260618150300 revoked INSERT from anon, but the function still ran
-- as the caller, so inserts were denied. Run it as its owner instead.
ALTER FUNCTION public.subscribe_newsletter(text) SECURITY DEFINER;

-- Set once the subscriber exists as a contact in Resend. NULL means still to be copied.
ALTER TABLE public.newsletter_subscribers
  ADD COLUMN IF NOT EXISTS resend_synced_at timestamptz;

-- One row per Sanity post, so a post is never emailed twice.
CREATE TABLE IF NOT EXISTS public.newsletter_post_sends (
  post_id text PRIMARY KEY,
  claimed_at timestamptz NOT NULL DEFAULT now(),
  broadcast_id text,
  sent_at timestamptz
);

ALTER TABLE public.newsletter_post_sends ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.newsletter_post_sends FROM anon, authenticated;
GRANT ALL ON public.newsletter_post_sends TO service_role;

-- Posts that were already live on 2026-12-16: mark as handled so editing them emails nobody.
INSERT INTO public.newsletter_post_sends (post_id, sent_at) VALUES
  ('737d5480-dd54-4feb-90cd-01abf95b4e97', now()),
  ('f5841894-d93d-4ced-8727-19669a9e1713', now()),
  ('ae65d8af-5d99-4e97-aaf3-cd37cbe3fecb', now()),
  ('75685009-a899-4d49-95db-14ff5b5fc184', now()),
  ('ece8d57f-bb8a-452a-b6b7-36ebdb223f5a', now()),
  ('c87faf04-6d47-44ef-9bd2-329a72c0bbf8', now()),
  ('a39ccb1a-12a6-43bf-92df-d02392279282', now()),
  ('aa1588e5-0afd-4532-84b6-42f609b90a92', now()),
  ('e2456b8d-5503-4355-b90a-064e152973f4', now()),
  ('1c1e56f5-49f7-4137-9aa4-31e018790fd2', now())
ON CONFLICT (post_id) DO NOTHING;
