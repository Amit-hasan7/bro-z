# TakeOff — launch & deployment guide

A static rider gallery: users sign up with a username + password, search for their
bike (auto-fills the model, year, engine and specs), upload a photo (background
removed in the browser), and their bike appears in the carousel. Content lives in
Supabase; the site itself is static (no build step).

## Folder structure

```
index.html  login.html  profile.html
css/   style.css  auth.css  gate.css  profile.css
js/    config.js  supabase.js  auth-gate.js  social.js  bg-remove.js
       bike-catalog.js   <- NEW: bike list + specs (edit this to add bikes)
       bike-suggest.js   <- NEW: search box + suggestions on the profile page
       script.js  login.js  profile.js
README.md  supabase-reset.sql
```

## What's new: bike search & auto-fill

1. On `profile.html`, press **Add your bike photo** (or open the bike section of an
   existing slide). A **Search your bike** box appears at the top of it.
2. Type part of a name (`r15`, `pulsar 150`, `gixxer`, `hornet`, `duke`, `155`…).
   Suggestions appear; use the mouse, or ↑ ↓ and Enter.
3. Picking one fills **Bike model**, **Year** (newest model year, editable) and **Engine**,
   and shows a card with the specs that will be used.
4. After **Upload bike photo** / **Save profile**, the carousel's information bar shows
   Year, Engine, Power, Top speed, Mileage and Weight. **View Full Specs** also lists
   Torque, Fuel tank and Gearbox. The "Add Story" image shows Power, Top speed and Weight.
5. Bikes that are not in the catalog still work: type the details by hand and the
   old information bar (Rider, Bike, Year, Engine…) is shown.
6. The carousel search box also finds a slide by make (`yamaha`), model or cc.
7. Riders with the same display name are placed next to each other, so searching
   that name shows all of their slides side by side.

**No database change is needed.** The profile page saves the catalog's exact bike
name, and the carousel looks the specs up again from `js/bike-catalog.js`.

To add a bike, add one line to `js/bike-catalog.js`:

```js
B('Make', 'Model', firstYear, lastYear_or_null, 'cc', 'Engine text', 'power', 'torque', 'top speed', 'mileage', 'weight', 'tank', 'gearbox', ['search', 'aliases']);
```

Keep the full name (`Make Model`) and the engine text at 30 characters or fewer.
Spec figures are approximate, so check them against the manufacturer if accuracy matters.

## What's new: soft fade for cut-off bikes

If a part of the bike is cropped in the original photo (for example a wheel runs off
the bottom edge), the cut-out used to end in a hard straight line. Now `js/bg-remove.js`
detects which edge of the photo cuts the bike and fades that edge out smoothly.
The carousel already draws its own ground shadow, so the fade blends into it.

- Works on the bottom, top, left and right edges, and only when the bike really touches
  that edge. A complete bike is left untouched.
- On `profile.html` there is a **Soften cut-off edges** checkbox (on by default).
  Untick it to get the plain cut-out; the preview updates without choosing the photo again.
- This **does not draw the missing part** (the wheel is not generated). It only hides
  the hard cut line. For the best result, upload a photo where the whole bike is in the frame.
- Photos that were already uploaded keep their old cut-out. A rider has to upload the
  photo again to get the fade.
- No database change is needed.

## 1) Supabase setup (first launch only)

1. Supabase Dashboard → **SQL Editor** → paste all of `supabase-setup.sql` → **Run**.
   (This file is not part of this zip. Use the copy you already have.)
   It creates `profiles`, `slides`, row-level-security policies and the public
   `bike-slides` storage bucket.
2. Check the verification output: both tables must show `rowsecurity = true`.
3. **Authentication → Sign In / Providers → Email** → turn **Confirm email OFF**
   (usernames are mapped to `@takeoff.local` addresses, so no real email is sent).
4. Keep **Allow new users to sign up** ON.

## 2) Launch-day reset (once, right before launch)

Run `supabase-reset.sql` in the **SQL Editor**, then **Storage → `bike-slides` →
select all → Delete**. Verify the SQL output shows `0` for accounts, profiles,
slides and photos.

> ⚠️ Never run `supabase-reset.sql` after real users have signed up.

## 3) Deploy

No build command. Publish directory = the folder that contains `index.html`.

**Netlify (easiest):** Netlify → Add new site → **Deploy manually** → drag the unzipped
`takeoff` folder into the box. To update later: Deploys → drag the folder again.

**Cloudflare Pages:** Workers & Pages → Create → Pages → **Upload assets** → upload the folder.

**Vercel:** `vercel --prod` from inside the folder (framework preset: Other, no build command).

**GitHub Pages:** push the files to the repository root → Settings → Pages →
deploy from branch `main` / root.

Then add the live URL in Supabase → **Authentication → URL Configuration**.

## 4) Updating a site that is already live (this update)

1. Unzip and replace the old files with the new ones (same folder structure).
2. Do **not** run any SQL. Do **not** run `supabase-reset.sql`.
3. Hard-refresh the site (Ctrl+Shift+R, or clear the cache on mobile) so the browser
   loads the new `js/` and `css/` files.

## 5) Quick test after deploy

1. Sign in → `profile.html` → Add your bike photo → type `r15` → pick **Yamaha R15 V4**.
   Model, year and engine must fill in, and a spec card appears.
2. Choose a photo → **Upload bike photo**.
3. Open `index.html`: the information bar under your bike should show the specs.
   Press **View Full Specs** to see the full list.
4. Type a bike that is not in the list: the form still saves and the slide shows
   the basic details.
5. Upload a photo where a wheel is cropped at the bottom. The preview message should say
   "Cut-off bottom edge softened", and the wheels fade out instead of ending in a hard line.
   Untick **Soften cut-off edges** to compare.

## 6) What users see

- First visit: `login.html` (sign in / sign up tabs).
- New account → `index.html` carousel, where the rider can browse everyone's slides.
- Upload is optional: a **+ Add your bike** button appears under the search box until
  the rider has their own slide. The account avatar (top right) opens the same profile page.
- Until the first bike is uploaded on a brand-new site, `index.html` shows the empty state
  with an **Upload your bike** button.
