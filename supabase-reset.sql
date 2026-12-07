-- HalvenMotos: pre-launch wipe.
--
-- ⚠️  DESTRUCTIVE — this deletes EVERY account, profile and slide.
--     Run it once, right before launch. Do not run it after real users sign up.
--
-- How to run:
--   Supabase Dashboard → SQL Editor → New query → paste everything → Run.
--
-- ⚠️  Also delete the photos (SQL cannot remove the actual files):
--   Storage → bike-slides → select all files → Delete
--   Then re-run the verification SELECT at the bottom and make sure all four
--   numbers are 0.

begin;

-- Community slides + profiles (also removed by the auth.users cascade below,
-- but we delete them explicitly so this works even on older schemas).
delete from public.slides;
delete from public.profiles;

-- All accounts. Cascades to auth.identities, auth.sessions, auth.refresh_tokens.
delete from auth.users;

commit;

-- Verification — every number must be 0 before you launch.
-- ("photos" becomes 0 only after you empty the bike-slides bucket in Storage.)
select
  (select count(*) from auth.users)                                      as accounts,
  (select count(*) from public.profiles)                                 as profiles,
  (select count(*) from public.slides)                                   as slides,
  (select count(*) from storage.objects where bucket_id = 'bike-slides') as photos;
