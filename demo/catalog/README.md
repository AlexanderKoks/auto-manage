# Mila Auto Parts catalog: UI concept (demo)

> Archived on December 21, 2026. The working catalog is in `platform/`. `vercel.json` redirects the old address to the new site; to bring the demo back, delete that file.

A demo of the public catalog page for the owner. Plain HTML/CSS/JS, no build step.
Run locally: `python3 -m http.server` in this folder, then open http://localhost:8000.

## Architecture
- `js/data.js` is the data layer. The UI works only with `PartsRepository`.
  - `mapSheet()` is the only place that knows the columns of the Google Sheet "Mila Auto Parts v2" (Parts + Fitments).
    It hides non-public statuses (`Draft`; public ones: Ready, Listed, Sold, Shipped) and internal fields (AddedBy, Location, DonorVIN, Notes).
  - Sources: `SiteSource` (what the site uses) = `ApiSource` (`/api/parts`) → on error `SnapshotSource` (JSON file).
    Settings in `js/config.js`: API address, snapshot, `includeSamples` (whether to add the `IsDemo` samples; turn off before a public launch).
    The bottom of the page shows where the data comes from: "Live inventory · updated …" or "UI concept · sample data".
- Live data (Vercel): `api/parts.mjs` and `api/img.mjs` → Apps Script Web App (`poc/public-api.gs`, a separate project that opens the sheet by id) → Google Sheet.
  - Apps Script returns only public statuses and columns, and photos as `gdrive:<id>`; Vercel turns them into `/api/img?id=…`.
  - Photos in Drive stay private: the bytes go through the script, only for photos of public parts, and are cached on the Vercel CDN for 30 days.
  - Freshness: 60 s script cache + 60 s CDN, so a new part from AppSheet shows up on the site in about 2 minutes.
  - Moving to Postgres later changes only `api/_script.mjs`; the site keeps calling `/api/parts` and `/api/img`.
  - Setup: `poc/live-site-setup.md`.
- `js/app.js` is the UI: Make → Model → Year picker that respects Fitments, search by OEM/SKU, filters, part card (`#part-<id>`).
- `js/car3d.js` is the 3D "X-ray" of a car (three.js r146, in `js/vendor`, MIT). Procedural bodies by type: Sedan, SUV, Truck (pickup with an open bed), Coupe. Each type = a side profile (`STYLES`) + landmarks (axles, bumper tips, start of the windshield and trunk). Part zones are described once on the sedan and carried over to any body by the landmarks; side panels, mirrors and hood sit on the body surface automatically. A stock part goes to its zone by PartName/Position (`zoneKey`).
  - Which body to show: `repo.modelInfo(vehicle)` → sheet **Models** (Make, Model, BodyStyle, Model3D, YearFrom, YearTo). Order: the model's own 3D file (Model3D) → body by BodyStyle → sedan with a "body style not set" caption. Types without their own body (Hatchback, Van, Wagon) are shown as the closest one (`STYLE_ALIAS`) with an honest caption.
  - On the left of the 3D view is an expandable panel with the cars that have parts (`repo.stockVehicles()`): groups "In stock" and "Sample listings", with body style and number of parts for each car. On desktop it is open and the model shifts right (`camera.setViewOffset`); on a phone it is collapsed and closes after a choice. The Make/Model picker also switches the 3D view; a choice in the list holds until the picker changes again.
  - Click: parts in stock have priority over the grey zones in front of them (hood, engine), and small parts are caught even with a miss of about 20 px.
  - New body type: add a block to `STYLES` (profile + landmarks + zone corrections in `overrides`, hidden zones in `hide`, for example the rear doors of a coupe).
- `models/` holds bodies for specific models. For now `c300.glb` (Hunyuan3D-2.1, generated on a PC from one 3/4 photo) and `c300.json` with measurements and a `viewer` block: landmarks, scales and manual zone corrections. New model: GLB + JSON + path in the Model3D column of the Models sheet.
- `data/sheet-snapshot.json` is a snapshot of the sheet: real parts (r01–r09), samples with `IsDemo=TRUE` (including a Ford F-150, to show the Truck body) and the `models` sheet.

## Proposed sheet changes
- New optional Parts columns: `Manufacturer`, `PartslinkNumber`, `TitleExtra`, `DiagramURL`.
- New sheet `Models`: one row per car model, not per part. Filled in once; not needed in the part form.

## Demo limits
- An artifact page on claude.ai cannot call external APIs, so it always shows the snapshot. Live data works only on Vercel.
- Photos are served as originals (WhatsApp, about 150–300 KB). For 100+ parts, add resizing (Vercel Image Optimization or Cloudinary/R2).
- The "Ask about this part" form sends nothing.
- The phone number comes from the site, (469) 587-7645. Google shows a different one; this needs to be confirmed.
