# HalvenMotos – deploy guide

## 1) Supabase (ekbar)
1. Supabase Dashboard → **SQL Editor** → `supabase-setup.sql` er sob ta paste kore **Run**.
   (Eta tables, permission (RLS) ar `bike-slides` storage bucket thik kore dey. Name/photo save, update, delete na hoyar main karon chilo missing permission.)
2. **Authentication → Sign In / Providers → Email** → *Confirm email* **OFF**.
3. Dhaka theke `js/config.js` e URL + anon key already ache.

## 2) Images
`images/` folder e tomar `tas.png, omor.png, jihad.png, himal.png, mead.png` copy koro.

## 3) Deploy
Static site – Netlify / Vercel / Cloudflare Pages / GitHub Pages e puro folder upload koro (build command nai, publish directory = root).
Deploy howar por Supabase → Authentication → URL Configuration e site URL ta add korte paro.
