# Parts inventory (mini CRM): comparison of ready-made tools

Date: December 5, 2026. Status: **recommendation, no implementation before approval.**

## New task (from Alex)
The parts technician photographs parts, and the photos are in Google Drive. Next to them is a list/database: part number, specs, dates, photos. A simple CRM-like inventory is needed: photo previews, filters, statuses (new / listed / sold), easy double-checking. eBay is the next step.

This changes the priority: **stock keeping** comes first, and eBay is one of the sales channels. With this task my earlier conclusion about AppSheet changes (see below).

## Where I disagree with the original idea

1. **Excel: no. Google Sheets: yes, but only as the engine, not as the technician's interface.** An Excel file on Drive cannot be edited properly from a phone by several people at once and does not show photos. A bare Google Sheet is also awkward on a phone: small cells, no visible photos, easy to wipe a row. The sheet needs an app layer on top.
2. **NoSQL is not needed.** The data is relational: donor car → parts → photos → listings → sales. These are tables with links. NoSQL would complicate reports ("how much did this car earn") for no benefit.
3. **Google Drive for photos is fine, with caveats:**
   - Good: cheap (15 GB free, from 30 GB per user in Workspace), backed up, the owner sees everything.
   - Bad: if photos are sorted into folders by hand and data is entered separately, the "photo ↔ part" link soon falls apart (a typo in a folder name, a photo in the wrong place). **The source of truth must be the database row, with photos attached to it by the app automatically**, not by hand.
   - For eBay: Drive links are not direct image links, and eBay will not reliably accept them as listing photos. Solution: when publishing, the integration downloads the photos from Drive and uploads them to eBay's photo service. So Drive does not block eBay; code does this instead of a link.

## Options (free plan limits checked on December 5, 2026)

| | AppSheet + Sheets + Drive | Airtable | Baserow / NocoDB (cloud) | Glide | Notion | Softr |
|---|---|---|---|---|---|---|
| Free for business? | **No**: free only for prototypes/personal use. Business: Starter $5, Core $10 per user/month; **Core is included in most paid Google Workspace plans** | Yes, but 1,000 records and 1 GB of attachments per base, 5 editors, 1,000 API calls/month | Baserow: 3,000 rows, 2 GB. NocoDB: 1,000 rows, 1 GB, 3 users | Free cannot be published; from $19–25/month | 5 MB per file, block limit for teams | A layer over Airtable/another database, so one more service |
| Phone photo straight into the record | Yes, native, with offline mode | Yes (mobile app) | Through the web, average | Yes | Awkward | Through the web |
| Where the photos are | Your Google Drive (a folder per record automatically) | Inside Airtable (1 GB runs out fast: about 400 parts × 8 photos) | Inside the service | Glide/Sheets | Notion | In the data source |
| Filters, statuses, gallery | Yes | Yes, the best UI | Yes | Yes | Basic | Yes |
| Data stays yours | Yes, a regular Google Sheet | CSV export | Yes, open-source self-host available | Partly | Export | n/a |
| Path to the eBay API | Apps Script / own service reads Sheets+Drive | Good API, but 1,000 calls on free | Has a REST API | Weak | Weak | Weak |

Sources: [AppSheet free use](https://support.google.com/appsheet/answer/10104499?hl=en), [AppSheet pricing](https://about.appsheet.com/pricing), [Airtable plans](https://support.airtable.com/docs/en/airtable-plans), [Baserow vs NocoDB free tiers](https://freetier.co/compare/baserow-vs-nocodb-cloud), [Glide pricing (a competitor's review, double-check)](https://www.zite.com/blog/glide-pricing), [Notion storage limits](https://www.notion.com/help/file-storage-limits-in-notion).

**Honestly about "free":** there is no completely free option that is legitimately allowed for a business and does not hit a photo limit within a couple of months. A realistic minimum is $0–20/month.

## Recommendation: AppSheet on top of Google Sheets + Google Drive

**Did the conclusion about AppSheet change?** Yes. Earlier I advised against it as a *way to publish to eBay* (manual CSV, photos by public links). In the new task AppSheet is *stock keeping*, and here it fits best: camera photos go straight into the record and are saved to your Drive automatically, with previews, filters, statuses, offline mode and a barcode scanner. eBay is connected later as a separate module, without manual CSV.

- **Cost:** if the company has a paid Google Workspace, most likely $0 (Core is included; check your plan). Otherwise AppSheet Starter at about $5 × 2 users = about $10/month. "Personal use" mode is not allowed for a business.
- **Time:** a working version in 2–4 days.
- **Why not Airtable:** nicer, but 1 GB of attachments on free runs out quickly, and Team costs $20–24 per user. Photos in Drive are cheaper and stay yours.

### Data structure (to scale later without rework)
- **Vehicles**, donor cars: VIN, make/model/year, purchase date, purchase price.
- **Parts**: SKU (`<last 6 of VIN>-<code>-<no.>`), vehicle_VIN, name, OEM number, brand, condition, storage location (shelf/bin), price, status, dates (added / listed / sold).
- **Photos**: part_SKU, file (Drive), order. A separate table, not 8 columns, so any number of photos is possible.
- **Listings**: part_SKU, marketplace (eBay, FB…), item_id, price, status, sale date, sale price, fee.

Part statuses: New → Photographed → Ready to list → Listed → Sold → Shipped.

A report available at once: profit per donor car (sum of part sales − purchase price), the key number for this business.

### Growth path
1. **Stage 1 (now):** AppSheet + Sheets + Drive, the technician enters, the owner checks. eBay is manual for now or through Team access (see ebay-admin-options.md), with item_id entered in Listings.
2. **Stage 2 (when listing regularly):** a small service (Google Apps Script or Cloud Run): on status "Ready" it takes the data and photos from Drive, creates an eBay listing through the API and saves the item_id; when it sells on eBay it sets the status "Sold". Plus AI: fills in the OEM number and name from a label photo.
3. **Stage 3 (with thousands of parts / several employees):** move the data from Sheets to Postgres (for example Supabase). The tables are already designed as relational, so the move is mechanical. The interface is AppSheet (supports external databases on higher plans) or our own PWA.

The Google Sheets limit is 10 million cells; with about 20 columns that is hundreds of thousands of parts, so stage 3 will not be needed soon.

## Not verified / to clarify
- Which Google account do you have: regular Gmail or Google Workspace (and which plan)? The AppSheet price depends on it.
- Can AppSheet automations call an external API on the Core plan? The docs call these premium features; the exact plan needs confirming. Fallback: scheduled Apps Script, which is free.
- Roughly how many parts a month and how many photos per part.
