# Live site: AppSheet → Google Sheet → site on Vercel

> Archive. Since December 21, 2026 parts and photos live in the database of the new site (`platform/`), and this setup is not used.

Updated December 8, 2026. Cost: $0 (Apps Script is free, Vercel Hobby for a demo).

```
Parts technician (AppSheet) → Google Sheet "Mila Auto Parts v2" → Apps Script Web App (public-api.gs)
      → Vercel /api/parts, /api/img (CDN cache) → demo/catalog site
```

What reaches the site: only parts with the status **Ready, Listed, Sold, Shipped** and only public columns.
Never: DonorVIN, Location, Notes, AddedBy, ListedAt, SoldAt, Draft rows. Fitments.Notes is shown on the site, so write there only what a buyer may see.
Photos in Drive stay private, folder access does not change.

## 1. Apps Script (5 min)
A separate project, not the one with the import script: Google does not give a web app the "current" sheet, so the API opens it by id.
1. script.google.com → **New project** → name it `Mila Parts Public API`.
2. Delete everything in `Code.gs`, paste the whole `poc/public-api.gs` → Save.
3. Pick the function **apiWarmUp** at the top → Run. Google asks for access: Review permissions → your account → Advanced → Go to … (unsafe) → Allow.
   The window asks for access to sheets and to the whole Drive: that is how Apps Script names any access. The script only reads the sheet and photos, changes nothing and does not open access to files.
4. The Execution log should say: `Public parts: N of M rows. Photos found: K.` It also lists photo paths missing from Drive and parts hidden by status.
5. **Deploy → New deployment** → gear → **Web app**. Execute as: **Me**. Who has access: **Anyone**. Deploy → copy the URL that ends in `/exec`.
   Check: open the URL in a browser, it should return JSON with `"parts":[...]`.

After editing the script: Deploy → Manage deployments → pencil → Version: **New version** → Deploy. The URL does not change.

## 2. Vercel (5 min)
1. vercel.com → Sign up with GitHub → Add New → Project → Import the `mila-auto-site` repository.
2. Framework Preset: **Other**. Root Directory: **demo/catalog**. Build Command: empty.
3. Environment Variables: `APPS_SCRIPT_URL` = the URL from step 1.5.
4. Deploy. The bottom of the site page should say **Live inventory · updated …**. If it says "UI concept · sample data", the site did not reach the API: open `<site>/api/parts` to see the error text.

The site takes its code from the main branch. Site updates arrive by merging to main, and Vercel rebuilds by itself.

## How it works
- A new part or a status change in AppSheet shows on the site in about 2 minutes (60 s script cache + 60 s CDN).
- The first load after adding many photos can take up to 10–20 seconds: the script looks for new photos in Drive in batches of 40.
- If a photo was replaced by a file with the same name: run `apiResetPhotoCache` in Apps Script, then `apiWarmUp`.
- If the API is down, the site shows the last snapshot from `data/sheet-snapshot.json` instead of an empty page.
- "Sample listing" examples are on (`js/config.js` → `includeSamples`). Set it to `false` before showing the site to buyers.

## Limits and next steps
- Vercel Hobby is meant for personal non-commercial projects. It suits a demo; a real shop site needs Vercel Pro ($20/month) or free Cloudflare Pages (the same files, with the functions rewritten as Pages Functions).
- Apps Script: up to about 30 simultaneous requests, so the CDN cache is required (it is there). For 1000+ parts or frequent changes, use Postgres (Supabase); only `api/_script.mjs` changes.
- Photos are not resized. For 100+ parts add resizing (Vercel Image Optimization or Cloudinary/R2).
