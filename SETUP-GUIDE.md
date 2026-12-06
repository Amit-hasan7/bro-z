# HalvenMotos setup guide

This site is plain static HTML/CSS/JS. Supabase provides **auth**, the **slides** table, and the **bike image storage**. Vercel serves the files.

## Files

```
index.html          carousel + bike upload modal
login.html          sign in / sign up page
css/style.css       carousel styles
css/auth.css        login page styles
js/config.js        Supabase URL/key + shared username helpers
js/social.js        social-link validation + brand icons
js/bg-remove.js     on-device background removal + auto-fit
js/script.js        carousel + upload logic
js/login.js         login page logic
images/             local bike PNGs
```

The Supabase **anon** key is public by design. Never put the **service_role** key in any frontend file.

---

## 1. Supabase Auth settings

Dashboard → **Authentication**:

1. **Sign In / Providers → Email** → **Enable**.
2. **Sign In / Providers → Email → Confirm email** → **OFF**.

   This is required because username accounts use a synthetic address
   (`username@halvenmotos.local`) that cannot receive mail.

3. **Settings → Allow new users to sign up** → **ON**.

4. **URL Configuration**
   - Site URL: `https://your-project.vercel.app`
   - Redirect URLs:
     - `https://your-project.vercel.app/**`
     - `http://localhost:8000/**`

---

## 2. Database + storage

Run these in **SQL Editor**. Run the blocks separately and paste **only SQL** (no prose).

### 2a. Table + RLS

```sql
create table if not exists public.slides (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  name         text not null,
  bike         text,
  bike_year    integer,
  bike_engine  text,
  bike_note    text,
  image_path   text not null,
  width        integer,
  height       integer,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

alter table public.slides enable row level security;

drop policy if exists "slides_select_all" on public.slides;
create policy "slides_select_all"
  on public.slides for select
  using (true);

drop policy if exists "slides_insert_own" on public.slides;
create policy "slides_insert_own"
  on public.slides for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "slides_update_own" on public.slides;
create policy "slides_update_own"
  on public.slides for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "slides_delete_own" on public.slides;
create policy "slides_delete_own"
  on public.slides for delete
  to authenticated
  using (auth.uid() = user_id);
```

### 2a1. Profiles table + RLS

Account-level info (display name, bio, social links). One row per rider.

```sql
create table if not exists public.profiles (
  user_id       uuid primary key references auth.users(id) on delete cascade,
  display_name  text,
  bio           text,
  social_links  jsonb not null default '[]'::jsonb,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_auth" on public.profiles;
create policy "profiles_select_auth"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own"
  on public.profiles for delete
  to authenticated
  using (auth.uid() = user_id);
```

### 2b. Table privileges

Supabase sometimes does not add these automatically for tables created in the SQL Editor.

```sql
grant usage on schema public to anon, authenticated;

grant select on table public.slides to anon, authenticated;
grant select on table public.profiles to authenticated;

grant insert, update, delete on table public.slides to authenticated;
grant insert, update, delete on table public.profiles to authenticated;
```

### 2c. Storage bucket + policies

```sql
insert into storage.buckets (id, name, public)
values ('bike-slides', 'bike-slides', true)
on conflict (id) do update set public = true;

drop policy if exists "bike_slides_read" on storage.objects;
create policy "bike_slides_read"
  on storage.objects for select
  using (bucket_id = 'bike-slides');

drop policy if exists "bike_slides_insert_own" on storage.objects;
create policy "bike_slides_insert_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'bike-slides'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "bike_slides_update_own" on storage.objects;
create policy "bike_slides_update_own"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'bike-slides'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'bike-slides'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "bike_slides_delete_own" on storage.objects;
create policy "bike_slides_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'bike-slides'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
```

### 2d. Verify

```sql
select
  has_table_privilege('anon', 'public.slides', 'select')          as anon_can_read,
  has_table_privilege('authenticated', 'public.slides', 'select') as auth_can_read,
  has_table_privilege('authenticated', 'public.slides', 'insert') as auth_can_insert,
  has_table_privilege('authenticated', 'public.slides', 'update') as auth_can_update,
  has_table_privilege('authenticated', 'public.slides', 'delete') as auth_can_delete;
```

All five columns must be `true`.

### 2e. Upgrading an existing project

If the database was created before the profile system, run these once:

```sql
-- Bike detail columns on slides
alter table public.slides add column if not exists bike_year integer;
alter table public.slides add column if not exists bike_engine text;
alter table public.slides add column if not exists bike_note text;

-- Profiles table (account-level info + social links)
create table if not exists public.profiles (
  user_id       uuid primary key references auth.users(id) on delete cascade,
  display_name  text,
  bio           text,
  social_links  jsonb not null default '[]'::jsonb,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
```

The grants in section 2b already cover the new columns/table.

### 2f. Clean slate before launch

The carousel loads every row from `public.slides`. To launch with no community slides,
run this once in the **SQL Editor** (it needs the service role, so use the Dashboard SQL
Editor, not the browser anon key):

```sql
delete from public.slides;
```

Then remove the matching images: **Storage → `bike-slides` → select all → Delete**. Delete
files from the Dashboard rather than with SQL, because deleting `storage.objects` rows
directly can leave the underlying files behind.

Verify:

```sql
select count(*) from public.slides;
```

`0` means the carousel will show only the built-in slides until riders upload again.

---

## 3. Username accounts

Supabase Auth has no native username login, so the site converts:

```
username  →  username@halvenmotos.local
```

- Usernames are lowercased and limited to `a-z`, `0-9`, `_`, length 3–20.
- The username is saved in `user_metadata.username`.
- No email is ever sent.
- **Password reset is not available** with this setup. If you need it later, add an optional
  recovery email and a reset flow.

---

## 3b. Background removal

Riders upload an ordinary photo. `js/bg-remove.js` removes the background **in the browser**
and auto-fits the result to the site’s 1780 × 960 bike box before upload. No API key, no
serverless function, and the photo is only sent to Supabase when the rider presses Upload.

How a photo is processed:

1. **Decode** the file (JPG/PNG/WebP, max 25 MB), apply phone EXIF rotation, and downscale the
   long edge to 2048 px.
2. **Fast paths**, used before any model download:
   - already transparent (alpha present) → keep it as-is;
   - border is ≥98% uniform white → local flood-fill removes the background.
3. **AI fallback** for real photos: `@imgly/background-removal@1.7.0` with the `isnet_fp16`
   model (~80 MB, one-time download, cached by the browser). The library is loaded from
   jsDelivr at runtime and the model from `staticimgly.com`.
4. **Trim + fit**: alpha bounds are cropped, a 1% margin is kept, and the cutout is scaled into
   the box without stretching. The output is a PNG under 8 MB. No shadow is baked in; the
   renderer adds it.

Notes:

- The background-removal output is stored at `<user_id>/bike.png`, same as before. The bucket
  is unchanged; the newer profile feature only adds the optional `social_url` column in
  section 2e.
- Model files are cached, so later uploads do not re-download them.
- First use needs internet access for the library + model. If the CDN is blocked, the upload
  shows an error and the rider can retry; the rest of the site still works.
- The site does **not** set COOP/COEP headers, so WASM runs single-threaded (slower but
  compatible with the existing cross-origin bike sprite and fonts). Do not add those headers
  just for this feature.
- `@imgly/background-removal` is **AGPL-3.0**. This repository is public and the pages link to
  [the source](https://github.com/Amit-hasan7/bro-z), which keeps the network-use requirement
  satisfied. If you ever make the repo private, you must comply with AGPL another way.

---

## 3c. Rider name + social link

Signed-in riders can open the account popup, change the display name, bike model, or social
profile link, and press **Save details** — no new photo is needed. The existing row is updated
in place, and the slide name, marquee text, search keywords, and spec panel refresh immediately.

- Name is trimmed to 20 characters; bike model to 30.
- The social field accepts a full `http(s)` URL or a bare domain. `instagram.com/yourname` is
  stored as `https://instagram.com/yourname`; only `http`/`https` links are accepted, so
  `@yourname` alone is rejected instead of producing a broken link.
- The platform is detected from the URL host and shown as a small brand icon in the spec panel
  header while that rider’s slide is active. Unknown domains get a generic globe icon.
- `social_url` is optional. Clear the field and save to remove the icon.
- If the database column has not been added yet, the name and bike still save, and the popup
  tells you to run the one-time SQL from section 2e.

---

## 4. Vercel

1. Commit and push:
   ```bash
   git add -A
   git commit -m "Add username/password auth"
   git push origin main
   ```
2. If the Vercel project is connected to the GitHub repo, it deploys automatically.
   Otherwise:
   ```bash
   npx vercel --prod
   ```
3. Vercel project settings for this static site:
   - Framework Preset: **Other**
   - Build Command: *(empty)*
   - Output Directory: `.`
   - Install Command: *(empty)*
4. Copy the deployment domain into Supabase **Site URL** / **Redirect URLs**.
5. Hard-refresh the deployed page after a deploy so an old cached `script.js` is not used.

No Vercel environment variables are needed. The anon key lives in `js/config.js`.

---

## 5. Troubleshooting

| Symptom | Fix |
|---|---|
| “Sign-ups are disabled” | Authentication → Settings → Allow new users to sign up = ON |
| Sign-up succeeds but no session | Confirm email is still ON. Turn it OFF. |
| “permission denied for table slides” | Run the grants in section 2b |
| “new row violates row-level security policy” | Check the insert/update policies in 2b and 2c |
| Upload fails with 403 | Storage policies or bucket missing; re-run 2c |
| Community slides never appear | Run the anon/authenticated SELECT grants |
| Account button always opens login | Session not detected; check `js/config.js` URL/key and hard-refresh |
| “The background remover could not load” | The jsDelivr/CDN download was blocked; check the connection and retry |
| Background removal is slow | First run downloads the ~80 MB model; later runs use the browser cache |
| “The bike in this photo is only … px wide” | The cutout is too small for the slide; use a closer or higher-resolution photo |
| HEIC upload rejected | iPhone HEIC is not decoded here; export the photo as JPG first |
| Social link does not appear | Run the `alter table … add social_url text` upgrade in section 2e |
| Social link rejected | Enter a full link like `instagram.com/yourname`; `@handle` alone is not a URL |

## 6. Security

- Keep RLS enabled on `public.slides` and `storage.objects`.
- The anon key is safe in the browser; the service_role key is **not**.
- The bucket is public so the carousel can load community bikes. Writes are still restricted to the owner’s `user_id/` folder.
