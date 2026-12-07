# HalvenMotos — launch guide

A static rider gallery: users sign up with a username + password, upload a bike
photo (background removed in the browser), and their bike appears in the
carousel. Content lives in Supabase; the site itself is static.

## 1) Supabase setup (once)

1. Supabase Dashboard → **SQL Editor** → paste all of `supabase-setup.sql` → **Run**.
   This creates `profiles`, `slides`, row-level-security policies and the public
   `bike-slides` storage bucket. It also removes stray policies, so re-run it if
   the project had an older setup.
2. Check the verification output at the bottom of the script: both tables must
   show `rowsecurity = true`, and only the `authenticated` role should have
   policies. Without login, `slides` and `profiles` must **not** be readable.
3. **Authentication → Sign In / Providers → Email** → turn **Confirm email OFF**
   (usernames are mapped to `@halvenmotos.local` addresses, so no real email is sent).
4. Keep **Allow new users to sign up** ON.

## 2) Launch-day reset (once, right before launch)

Run `supabase-reset.sql` in the **SQL Editor**. It deletes every account,
profile, slide and photo row. Then clear the files:

**Storage → `bike-slides` → select all → Delete**.

Verify the SQL output shows `0` for accounts, profiles, slides and photos.

> ⚠️ Never run `supabase-reset.sql` again after real users have signed up.

## 3) Deploy

Static site — Netlify / Vercel / Cloudflare Pages / GitHub Pages.
No build command; publish directory = repository root.

After deploying, add the site URL in Supabase → **Authentication → URL Configuration**.

## 4) What users see

- First visit: `login.html` (sign in / sign up tabs).
- New account → `profile.html` → add a name, bio, social links and a bike photo.
- The photo is processed on-device (background removed), then shown in the
  carousel on `index.html`.
- Until the first bike is uploaded, `index.html` shows the empty state with an
  **Upload your bike** button.
