# Parts admin: listing parts on eBay from a phone

Date: December 5, 2026. Status: **options to choose from, no implementation before approval.**

## Task
The parts technician photographs a removed part with a phone, enters minimal data, and the part appears on eBay. What matters: simple for the technician, no fitment mistakes, scales as volume grows.

## Main research findings
1. **eBay already has almost everything out of the box:**
   - *Team access* (formerly Multi-user access): free, unlimited users. The technician can get "create drafts" rights only, and the owner publishes. All actions are logged. Needs Seller Hub; the technician needs their own eBay account with 2FA. [eBay Help](https://www.ebay.com/help/account/team-access/team-access?id=5197)
   - *Magical listing*: since November 2026 a listing in the US can start from a phone photo, and AI fills in the fields. [Digital Commerce 360](https://www.digitalcommerce360.com/2026/11/11/ebay-visual-identification-magical-listing-tool/)
   - *Fitment Plus Auto*: since October 2025 eBay adds vehicle compatibility by itself if the listing has a brand + part number. [eBay Seller Center](https://www.ebay.com/sellercenter/news/2025-october/fitment-plus-auto)

   Conclusion: **the most valuable thing the technician can do is take a sharp photo of the label with the OEM part number.** eBay fills in most of the rest.
2. **Not verified:** whether Team access works inside the eBay mobile app (the help page describes only the web Seller Hub) and how well magical listing recognizes auto parts. A 30-minute test with 5 real parts is needed.

## Options

### Option A. Native eBay: Team access + mobile app / Seller Hub in the browser
The technician gets access to the store account with "drafts" rights, takes photos in the app or in Seller Hub in the phone browser, AI fills in the fields, the technician enters the part number, donor VIN and price; the owner checks and publishes.
- **Cost:** $0 (only the usual eBay fees).
- **Time to launch:** 1 day.
- **Pros:** no development, the official way, fitment and AI from eBay, an action log.
- **Cons:** no own database (you cannot see which donor car a part came from or how much each car earned); the eBay UI is not built around your process; depends on how Team access works on mobile.
- **Scalability:** medium. Fine up to about 100–200 listings a month for 1–2 people.

### Option B. No-code: Google AppSheet (or Google Form) + Google Sheets + bulk CSV upload to Seller Hub
The technician fills in a form on the phone (photo, number, donor, price). The data is in a Google Sheet. Once a day the owner exports a CSV in the eBay template and uploads it through Seller Hub Reports → Upload. [eBay templates](https://pages.ebay.com/sh/reports/help/uploadable-file-feeds)
- **Cost:** $0–$20/month (AppSheet Core is included in some Google Workspace plans; check yours).
- **Time to launch:** 3–5 days.
- **Pros:** own database (a sheet), a simple form, custom fields.
- **Cons:** eBay needs photos at public URLs, which works badly with Google Drive (extra setup or hosting). A manual CSV step. The sheet breaks down with growth and several users. **In my view this is the most fragile option**: it looks simple but hides a lot of manual work.
- **Scalability:** low.

### Option C. Ready-made listing tools (Vendoo, List Perfectly, Crosslist, Nifty)
- **Cost:** about $15–$99/month (Vendoo from $14.99, List Perfectly from $29, Crosslist from $29.99). [Comparison, November 2026](https://www.analyticsinsight.net/ecommerce/vendoo-vs-list-perfectly-vs-crosslist-vs-nifty)
- **Pros:** cross-posting to several marketplaces; Vendoo has a mobile app.
- **Cons:** made for reselling clothes and general goods; the sources show no eBay Motors fitment support; multi-user mode not confirmed. For auto parts they add little over option A.
- **Recommendation:** **not advised**, unless you also plan to sell in bulk on Facebook Marketplace/Mercari.

### Option D. Own PWA (web app for the phone) + AI recognition + eBay API
A simple screen for the technician: "New part" → choose the donor car (VIN) → 3–8 photos + a photo of the label → AI (Claude vision) reads the part number, brand and type, suggests a title/description and a price from similar sales → the technician confirms → draft → the owner publishes to eBay with one tap.

Example stack: Next.js (PWA) + Supabase (Postgres, auth, photo storage with public URLs) + eBay API + Claude API.
- **Cost:** MVP development 2–4 weeks. Running: Supabase $0–$25/month, hosting (Vercel) $0–$20/month, AI about 1–3 cents per part. An eBay Developer account is free.
- **eBay API requirements (honestly about the difficulties):**
  - Developer account + production keyset; production requires subscribing to Marketplace Account Deletion notifications (or an exemption), otherwise the key is disabled. [eBay](https://developer.ebay.com/develop/guides/sell/marketplace-user-account-deletion)
  - OAuth: the store owner authorizes the app once (user token through the authorization code grant), then the app refreshes the token itself.
  - The Inventory API requires business policies (payment/shipping/returns) and a merchant location. **Important: listings created through the Inventory API cannot be edited in Seller Hub**, only through the API, i.e. through our admin. [eBay Inventory API](https://developer.ebay.com/api-docs/sell/inventory/static/overview.html)
  - The alternative is the old Trading API (AddFixedPriceItem): as far as I understand, those listings stay editable in Seller Hub, but a test must confirm it before choosing.
- **Pros:** own database "part ↔ donor car ↔ listing ↔ sale", so you can calculate profit per purchased car (the key metric for this business). A UI made for the technician (large buttons, offline photo queue). The same backend later serves the service side, landing page and CRM.
- **Cons:** needs a developer and maintenance; risk of eBay API changes; no result for the first 2–4 weeks.
- **Scalability:** high (several employees, thousands of parts, other marketplaces).

## Summary

| | A. Native eBay | B. AppSheet+CSV | C. Listing tools | D. Own PWA |
|---|---|---|---|---|
| Monthly cost | $0 | $0–20 | $15–99 | $0–50 + development |
| Launch | 1 day | 3–5 days | 1–2 days | 2–4 weeks |
| Ease for the technician | good | good | medium | best (tailored) |
| Fitment | eBay itself | manual/template | not confirmed | eBay itself + AI |
| Own database and analytics | no | weak | no | yes |
| Scalability | medium | low | medium | high |

## Recommendation: in stages A → D, skip B and C

**I do not agree with writing our own app right away.** Until the real volume (parts per month) is known, and how well eBay recognizes these parts by itself, development is a blind bet.

1. **Week 1: option A.** Turn on Team access, give the technician draft rights, test on 10–20 parts. Introduce an SKU rule from the start that can later move to our own system unchanged: `<last 6 of the donor VIN>-<part code>-<sequence no.>`, for example `005056-ALT-01`. Put the donor VIN in the SKU/Custom label field.
2. **After 3–4 weeks: decide by the numbers.** If there are more than about 100 parts a month, the technician finds it inconvenient, or profit per car is needed, build option D. Thanks to the SKU, old listings can be imported into the new database.
3. **Design option D as a shared backend** (cars, parts, listings, service customers), so that online service booking and repair tracking can be built on it later.

## Questions before starting
- Roughly how many parts a month do you plan to list?
- Does the store already have business policies (shipping/returns) in eBay?
- Which parts mostly (large ones such as engines/transmissions by freight, or small ones by parcel)? Shipping and templates depend on it.
- Who checks and publishes: the owner or the technician?
