# Mila Auto: platform (pilot)

Auto service and parts website plus admin in one project: **Next.js 16 + Payload CMS 3 + Postgres + S3** (in the pilot, the database and photos are in Supabase).
Live pilot: https://mila-pilot-taupe.vercel.app, admin at `/admin`.

All site content and data are in English; ES/RU are translations (Payload localization, fallback to EN).

## What is inside

| Path | What |
|---|---|
| `src/collections/` | Services, Parts (+fitments), Vehicles (donor cars, staff only), Leads, Media, Users (staff), Bookings (not in use, hidden) |
| `src/globals/Settings.ts` | phone, address, hours |
| `src/access/roles.ts` | roles: owner, admin, parts-editor, service-advisor, content-editor |
| `src/lib/env.ts` | **all configuration**: environment variables are validated at startup |
| `src/lib/data/*` | the only data access layer for pages |
| `src/lib/email.ts`, `sms.ts`, `security.ts` | email/SMS providers and form protection behind one interface |
| `src/app/(frontend)/[locale]/` | site: home, services, parts (search/filters), part page + question form |
| `src/proxy.ts` | languages: EN without a prefix, `/es`, `/ru`; `/en/...` → 301 |
| `src/migrations/` | database schema migrations (the only way to change the schema in production) |
| `src/seed/`, `seed-data/` | pilot test data: admin, services in EN/ES/RU, 9 real parts with photos |

## Run locally

```bash
cd platform
cp .env.example .env          # fill in DATABASE_URL, PAYLOAD_SECRET, SEED_ADMIN_*
npm ci
npm run migrate               # create the tables
npm run seed                  # test data
npm run dev                   # http://localhost:3000, admin at /admin
```

Local Postgres: `docker compose up db` or any Postgres 16.

**For `dev` and tests, `DATABASE_URL` in `.env` must be local.** `npm run dev` changes the database schema by itself unless `PAYLOAD_DB_PUSH=false` is set,
and `test:int` and `test:e2e` create records, change booking rules and add a test admin.

## Checks

```bash
npm run typecheck && npm run lint
npm run test:int              # access rules: only Ready/Listed are public, without internal fields
npm run test:e2e              # languages, redirects, call buttons (needs a running site)
```

CI: `.github/workflows/platform-ci.yml` (typecheck, lint, migrate, int tests, build).

## Deploy

| | Test site | Main site |
|---|---|---|
| Branch | `staging` | `main` |
| Vercel project | its own (test) | `mila-pilot` |
| Database and photos | its own Supabase project | the live Supabase project |
| `SITE_STAGE` | `test` | `pilot`, then `production` |

1. Work in a feature branch, open a PR to `main`.
2. Merge the feature branch into `staging` and push: the test site is updated. Alex checks it there.
3. After Alex's OK merge the PR to `main`: it goes live. Never merge `staging` into `main` or into a feature branch: it can hold work that was not approved.

`staging` is disposable. When it holds rejected work or conflicts, recreate it from `main` plus the branches being checked.
A rejected migration stays in the test database: then empty that database (test project only) and redeploy, the seed fills it again.
Never give the test site the live `DATABASE_URL`, `S3_*` or eBay production keys, and do not copy customer requests to it.

Every build, on both sites, runs `build:deploy`: migrations → seed → build.

Preview builds of other branches are off (Settings → Build and Deployment → Ignored Build Step → *Only build production*):
Preview and Production share `DATABASE_URL` and `S3_*`, so a migration from a branch would change the live database before the merge.
Turn them back on only together with a separate database and storage for Preview. The test site does not need them.

## First setup (free plans, about 10 minutes)

The pilot uses one Supabase project for both the database and photos (Supabase Storage speaks the S3 API),
so only two accounts are needed: Supabase and Vercel. In production, photos can move to R2 by changing `S3_*`.

**1. Supabase (Free)** → New project (region US East). Save the database password.
- `DATABASE_URL`: **Connect** button → *Transaction pooler* → URI (port 6543), put the password in.
- Storage → New bucket `media` (private).
- Storage → Settings → S3: enable it, **New access key**. The endpoint and region are there too.
  - `S3_BUCKET=media`
  - `S3_ENDPOINT=https://<project_ref>.storage.supabase.co/storage/v1/s3`
  - `S3_REGION=<project region, e.g. us-east-1>`
  - `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`

**2. Vercel (Hobby)** → Add New → Project → Import `mila-auto-site`.
- Root Directory: `platform`, Framework: Next.js.
- Build Command: `npm run build:deploy` (migrations → seed → build; running the seed again duplicates nothing).
- Environment Variables: everything from step 1 plus
  - `PAYLOAD_SECRET` = 32+ random characters
  - `SITE_STAGE=pilot`
  - `SITE_URL=https://<project>.vercel.app` (the address is known after the first deploy; change it and Redeploy)
  - `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` (first sign-in to `/admin`, then change the password)
- Production Branch: `main` (Settings → Environments → Production → Branch Tracking).
- Ignored Build Step: *Only build production* (for the reason, see "Deploy").

**3.** Open `https://<project>.vercel.app` and `/admin`.

In the pilot: `noindex`, a red "Pilot" banner, emails and SMS go to the log (no own domain and no 10DLC yet).
Supabase Free pauses after a week without requests and makes no backups.
Vercel Hobby is for non-commercial use only: showing the pilot to the owner is fine, taking customers is not.

**Test site.** The same steps with their own database, storage and keys, and these differences:
- Supabase: a new project in its own Free organization (in a paid organization a second project is billed). New bucket `media`, new S3 keys.
- Vercel: a second project from the same repository. Production Branch: `staging`. `SITE_STAGE=test`, a new `PAYLOAD_SECRET`, `SITE_URL` = the address of the test project.
- Leave eBay, Resend, Twilio and Turnstile variables empty.
- Set `SEED_ADMIN_*` before the first build: while there is no admin, anyone who opens `/admin` can create one.
- Vercel first builds `main`. After the import switch the Production Branch to `staging` and push to `staging`: Redeploy would build `main` again.
- Set Ignored Build Step to *Only build production* here too. Otherwise every branch builds against the test database at the same time.
- Variables can be imported from a file (Environment Variables → Import .env). `SITE_URL` needs `https://`. Use only letters and digits in the database password, or percent-encode it in `DATABASE_URL`.
- Check that it is not the live database: the site and `/admin` show a yellow "Test site" bar, and Parts has only `MA-R01`…`MA-R09`.

## Importing a batch of parts (folder + xlsx)

A batch is a folder "car / part / photos + Processed" and an xlsx with the sheet v2 columns (tabs Parts and Fitments).

```bash
npm run import:parts -- --dir "<batch folder>"            # dry run, writes nothing
npm run import:parts -- --dir "..." --publish SKU1,SKU2 --apply             # writes to the database in .env, these SKUs become Ready
```

- Matching is by SKU; an existing SKU is not overwritten (edit it in /admin).
- Rows without Make/Model/YearFrom/PartName are skipped.
- Photos: only those listed in Photo1..10; `Review/` folders are ignored, studio photos (`Processed/`) come first, compressed to 2000 px webp.
- Notes go to the internal notes and never reach the site.
- Importing to the live site: set `DATABASE_URL` and `S3_*` from Vercel only for the time of the command, then put the local database back in `.env`.
- Proven order: dry run, show the list, `--only` with the new SKUs, then `--apply`. The first parts are in the database as `MA-R01`…`MA-R09` and have other SKUs in the sheet: without `--only` they would be duplicated.

## eBay listings file (Seller Hub bulk upload)

Works without an eBay developer account. One file creates complete scheduled listings: category, photos, price, policies, packed weight and size, item specifics.

1. In the part fill in "Packed for shipping" (weight in lb, sides in inches, in the box). Pickup-only parts do not need it: set eBay shipping to "Local pickup only".
2. `/admin` → Parts. The "eBay listings" box above the list: choose when the listings go live (Dallas time, 1 hour to 3 weeks ahead). It shows how many Ready parts go into the file, and which are left out and why.
3. Download CSV for Seller Hub. Same file: `GET /api/parts/ebay-listings` (owner, admin, parts-editor). Options: `?start=2027-01-12T12:00` (Dallas time), `?status=Listed`, `?ids=1,2,3`, `?includeListed=1`, `?format=json`.
4. eBay Seller Hub → Reports → Uploads → choose the file. Open the result report: every row should be a success.
5. The listings wait in Scheduled and **go live by themselves** at the start time. Check them there first.
6. In `/admin` select the uploaded parts → Edit → tick "Already uploaded to eBay". Otherwise the next file contains them again and eBay gets duplicates. When the listings are live, paste the eBay link into each part's eBay URL field: the site then shows "Buy on eBay".

What eBay requires (learned from real uploads, 2026-12-24)
- The file must say `SiteID=eBayMotors`, otherwise eBay refuses the category ids. The header in `LISTING_COLUMNS` (`src/lib/ebay.ts`) is from a file eBay accepted.
- Business policies are matched by name. The names are in `EBAY_POLICIES` (`src/lib/ebay.ts`): if a policy is renamed on eBay, rename it there too.

| Part | Shipping policy | Payment policy |
|---|---|---|
| Fits USPS limits | `Ship - Standard parcel` | `Payment - Immediate` |
| Too big or heavy | `Ship - Oversize UPS or pickup` | `Payment - Immediate` |
| Local pickup only | `Ship - Local pickup only` | `Payment - Pickup` (eBay refuses immediate payment here) |

- All parts use `Returns - 30 days buyer pays`. A shipped **new** part over $10 needs free returns on eBay, so it is left out unless it is pickup only.
- Standard or oversize is worked out from the packed size: up to 70 lb, 130 in length + girth, and 70 lb dimensional weight (volume / 166). "eBay shipping" on the part overrides it.
- The place is sent as the ZIP code from Company settings. eBay reads the schedule time as UTC: the export converts it.
- No links, emails or phone numbers in the text: eBay hides such a listing ("Offering to buy or sell outside of eBay"). The export removes links and emails (`src/lib/strip-links.ts`), **not phone numbers**: do not write them in descriptions or fitment notes.
- If an upload failed, fix it and download a new file: eBay may refuse a file name it has already seen.

Notes
- Category: the part's "eBay category ID" field, otherwise guessed from the part name (`src/lib/ebay.ts`). Unknown names are left out until the id is set.
- Photos go to eBay as JPEG via `/api/media/<id>/ebay.jpg` (uploads are stored as WebP). eBay downloads them from the live site, so the site must be online.
- Fitments are listed in the description, not as eBay compatibility rows.
- The older "Create new drafts" file is gone: eBay ignored policies and the place in it, and refused the categories.

## Where to change passwords and keys

All secrets live in two places only: Supabase (the source) and Vercel → Project → Settings →
Environment Variables (the copy for the site). They are not, and must never be, in the repository, chats or sheets.
**After changing any variable in Vercel, Redeploy** (Deployments → ⋯ → Redeploy), otherwise the site keeps the old values.

| What | Where to change it | What to update after |
|---|---|---|
| Database password | Supabase → Project Settings → Database → **Reset database password** | `DATABASE_URL` in Vercel (new password in the string) → Redeploy. The old string stops working at once. |
| S3 keys (photos) | Supabase → Storage → S3 → **New access key**, delete the old key (Revoke) | `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` in Vercel → Redeploy |
| `PAYLOAD_SECRET` | Generate a new string of 32+ characters | Vercel → Redeploy. Everyone signed in to `/admin` is signed out, no data is lost. |
| Admin password | `/admin` → top right corner → your profile → **Change password** | Nothing. `SEED_ADMIN_*` does not affect an existing user. |
| Forgotten admin password | `/admin/forgot` does not work in the pilot (emails go to the log). A second admin changes the password in Users, or delete the user in Supabase → Table editor → `users` and Redeploy with new `SEED_ADMIN_*` | n/a |
| `SEED_ADMIN_EMAIL/PASSWORD` | After the first sign-in, **delete both variables** in Vercel | The seed skips creating the admin, and the password does not stay in the settings |
| Account access | Supabase and Vercel → Account → turn on 2FA; when handing over to the company, add the owner and remove yourself | n/a |

Do not give staff the `admin` role: create them in `/admin` → Users with the roles `parts-editor`, `service-advisor`, `content-editor`.

## Moving to paid plans (about 1 working day)

1. Supabase → Upgrade to Pro (same project, the data stays, backups turn on)
   or `pg_dump` → new database in the company account → new `DATABASE_URL`.
2. Vercel → move the project to the company team on Pro.
3. Domain → DNS to Vercel → `SITE_URL=https://<domain>`, `SITE_STAGE=production`.
4. Email: domain in Resend, SPF/DKIM/DMARC → `EMAIL_PROVIDER=resend`, `NOTIFY_EMAIL`.
5. Turnstile keys; SMS only after A2P 10DLC registration.
6. Delete test requests, check backup and restore, run e2e on the live domain.

Leaving Vercel/Supabase: `output: 'standalone'` + `Dockerfile` run on any Node host,
the database is plain Postgres, files are any S3. The code does not change, only the environment variables.

## Rules (checked in every PR)

- No hardcoded domains, keys or ids: only `src/lib/env.ts`.
- Standard interfaces only: Postgres through Payload, files through the S3 API. No Vercel KV/Blob/Edge Config and no Supabase Auth/Realtime.
- Pages read data only through `src/lib/data/*`.
- The database schema changes only by migration: `npm run migrate:create <name>`.
- Secrets only in the host's environment variables; `.env` is never committed.

## Known limits of the pilot

- The car photo in the hero is a placeholder of unknown origin: replace it with your own before launch.
- Unconfirmed facts (warranty, reviews, shipping and returns) are listed in `src/components/admin/Attention.tsx`; service prices in `src/seed/services.ts` are placeholders.
- The rate limit is kept in process memory (weak on serverless); the main protection is Turnstile, turned on by its keys.
- Customer accounts (Google/Apple) are phase 2, in a separate table, not through Payload Users.
- Selling parts: for now a "Buy on eBay" button + a request form; cart and payment are still to be decided.

## Interactive 3D shop (services page)

`src/components/service-shop/`: the shop from the inside. Point at a bay, click, and the camera flies to the hood, the wheel or the paint booth.

| File | What |
|---|---|
| `nodes.ts` | the path shop → bay → service, which service each point opens, symptom shortcuts |
| `models.ts` | cars, engine, lift, tools: all drawn in code, no downloaded models |
| `scene.ts` | room, light, cameras, animations (three.js, loaded only when the section is near the screen) |
| `ServiceShop.tsx` | labels, buttons, service panel. Texts of the shop: `src/i18n/shop.ts` |

- Title, price, time and lists come from Services in `/admin`. An unpublished service disappears from the shop too.
- A new service shows in the list at once. To put it into the shop, follow the steps at the top of `nodes.ts`.
- Links straight to a service in the shop: `/services#shop-brakes` (names in `POINTS`).
- Without WebGL the picture `public/img/shop/poster*.webp` stays, with the buttons. After a visible change of the shop, make the pictures again from a screenshot of the canvas.

## Service booking (off)
Removed from the site and the admin on 2026-12-26: the shop does not take online bookings. Customers call; `CallButton` is the main action on every page, and `/book` redirects to `/services` (307).

Kept, so it can come back without losing data:
- Tables and collections `bookings`, `booking-exceptions` (hidden in the admin), the booking fields in Company settings and Services (hidden tab and row).
- The rules and their tests: `src/lib/booking/`. `time.ts` is also used by the eBay schedule. Times are stored in UTC, rules are applied in Dallas time.

To bring it back, take the page, the form and the Schedule view from git history before this change (`git log -- platform/src/components/BookingForm.tsx`), then unhide the collections, the settings tab and the service fields.
- The columns `preferred_date`, `time_slot` (bookings) and `time_slots` (settings) are no longer used. A later migration can drop them after the rollout.
