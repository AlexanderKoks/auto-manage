# PoC: AppSheet setup for parts inventory (v2, simplified)

> Archive. Since December 21, 2026 AppSheet is not used; parts and photos are kept in the site admin.

Updated December 7, 2026. Cost: $0 (prototype mode, up to 10 test users).

Sheet v2 in Google Drive: **"Mila Auto Parts v2"** · template: `poc/mila-parts-template-v2.xlsx`.
The sheet, the `Parts_Images` folder and the `appsheet` folder must sit side by side: photo paths in the sheet are relative.
The old sheet (v1) is no longer needed. It is better to create the app again from v2 (Extensions → AppSheet → Create an app): it is faster than reworking v1.

> AppSheet menu names change sometimes, so search by meaning. Uncertain places are marked "check".

## What changed in v2
- A part is described the way an eBay title is: **2023-2025 Kia Sportage Left Driver Side Headlight OEM 92101-DW**. That is the set of fields.
- **5 required fields:** Make, Model, Year from, Part name, Photo 1. The rest is optional.
- **The listing title (Title) builds itself** from the fields.
- **Up to 10 photos** right in the part form: the next photo field appears once the previous one is filled.
- **Compatibility** (fits other cars) is a separate table, Fitments: one part → many "make / model / years" rows.
- Donor car, purchase dates and so on are optional (the Vehicles sheet can be left out of the PoC entirely).

In the template, headers of required columns are orange, optional ones are grey.

> All content of the app, sheet and site is in English: values, statuses, screen and button names.

## Tables

| Sheet | Purpose | Key | In the PoC |
|---|---|---|---|
| Parts | Parts, photos, title | PartID | required |
| Fitments | Extra compatibility | FitmentID | required |
| Listings | Listings and sale price | ListingID | optional |
| Vehicles | Donor cars (profit per car) | VIN | optional |
| Reference | Value lists, do not connect | n/a | n/a |

## 1. Create the app
1. Open sheet v2 → **Extensions → AppSheet → Create an app**.
2. On the left **Data → "+" → Add table → Google Sheets → this sheet** → add **Fitments** (and Listings, Vehicles if wanted). AppSheet connects Parts by itself; if not, add it the same way.

## 2. Parts columns (the main part)

| Column | Type | Required | Settings |
|---|---|---|---|
| PartID | Text | | **Key ✔**, Initial value `UNIQUEID()`, Show ✘ |
| SKU | Text | | Editable ✘, Initial value: `CONCATENATE(UPPER(LEFT([Make],3)), "-", TEXT(TODAY(),"YYMMDD"), "-", RIGHT([PartID],4))` |
| Title | Text | | **Label ✔**, Editable ✘, App formula: see below |
| Make | Text | ✔ | |
| Model | Text | ✔ | |
| YearFrom | Number | ✔ | |
| YearTo | Number | | empty = a single year |
| PartName | Enum | ✔ | Values from the Reference sheet (Headlight, Tail Light, Side Mirror…). Turn on **Allow other values** |
| Position | Enum | | Left Driver Side, Right Passenger Side, Front, Rear, Front Left, Front Right, Rear Left, Rear Right, Upper, Lower |
| OEMNumber | Text | | |
| Condition | Enum | | Used, New, Seller refurbished, For parts or not working. Initial `"Used"` |
| Price | Price | | |
| Status | Enum | | Draft, Ready, Listed, Sold, Shipped. Initial `"Draft"` |
| Photo1 | **Image** | ✔ | main photo |
| Photo2 … Photo10 | **Image** | | **Show_If** for PhotoN: `ISNOTBLANK([Photo{N-1}])`, for example for Photo2: `ISNOTBLANK([Photo1])` |
| DonorVIN | Text (or Ref → Vehicles if Vehicles is connected) | | donor car |
| Location | Text | | shelf |
| Notes | LongText | | |
| AddedBy | Email | | Initial `USEREMAIL()`, Editable ✘, Show ✘ |
| AddedAt | Date | | Initial `TODAY()`, Editable ✘ |
| ListedAt, SoldAt | Date | | Show ✘ in the form (filled in by the buttons) |

**Title** (App formula):
```
CONCATENATE(
  [YearFrom],
  IF(AND(ISNOTBLANK([YearTo]), [YearTo] <> [YearFrom]), CONCATENATE("-", [YearTo]), ""),
  " ", [Make], " ", [Model],
  IF(ISNOTBLANK([Position]), CONCATENATE(" ", [Position]), ""),
  " ", [PartName],
  IF(ISNOTBLANK([OEMNumber]), CONCATENATE(" OEM ", [OEMNumber]), "")
)
```
Result: `2023-2025 Kia Sportage Left Driver Side Headlight OEM 92101-DW`.

**The eBay limit is 80 characters in a title.** Add a virtual column `TitleLength` = `LEN([Title])` and a Format rule: red if `LEN([Title]) > 80`. Check: with long names Position may need shortening (for example "Left" instead of "Left Driver Side").

Why 10 photo columns and not a separate photo table: all photos are taken in one form, without going into subforms. For eBay this is an array of up to 10 links and maps one to one. If more than 10 are ever needed, move them to a separate table; a script can migrate the data.

## 3. Fitments columns (compatibility)

| Column | Type | Required | Settings |
|---|---|---|---|
| FitmentID | Text | | Key ✔, Initial `UNIQUEID()`, Show ✘ |
| PartID | Ref → Parts | ✔ | **Is a part of ✔** |
| Make | Text | ✔ | Initial value: `[PartID].[Make]` |
| Model | Text | ✔ | |
| YearFrom | Number | ✔ | |
| YearTo | Number | | |
| Notes | Text | | engine/trim, if it matters |

Thanks to "Is a part of", the part form shows a **Fitments → New** block: "BMW / 5 Series / 2017 / 2020" can be added while creating the part.

AppSheet creates the virtual column `Related Fitments` in Parts by itself. For convenience add a virtual column `FitsAlso`:
```
TEXT(SELECT(Fitments[Model], [PartID] = [_THISROW].[PartID]))
```

**Important about eBay:** since October 2025 eBay has Fitment Plus: if a listing has a brand and an OEM number, eBay finds the compatible cars itself. So fill in Fitments **only when there is no number or extra compatibility is known for sure**. There is no need to type in all models by hand: it is slow and a source of errors. In the eBay integration each Fitments row becomes Compatibility rows (Year / Make / Model) with the year range expanded.

## 4. Listings and Vehicles (optional)
- **Listings:** ListingID (Key, `UNIQUEID()`), PartID (Ref → Parts, Is a part of ✔), Platform (Enum: eBay, Facebook, Other; Initial `"eBay"`), ItemNumber, ListPrice, ListedAt (`TODAY()`), SoldPrice, Fees, SoldAt.
- **Vehicles:** VIN (Key), Make, Model, Year, PurchasePrice; all optional except VIN. If connected, make Parts.DonorVIN a Ref → Vehicles.

## 5. Filters (Slices) on Parts
| Slice | Condition |
|---|---|
| Parts_Ready | `[Status] = "Ready"` |
| Parts_Listed | `[Status] = "Listed"` |
| Parts_Sold | `IN([Status], {"Sold", "Shipped"})` |

## 6. Buttons (Actions) on Parts
Type "Data: set the values of some columns in this row", Position: Prominent.

| Button | What it sets | Show if |
|---|---|---|
| Ready | Status = `"Ready"` | `[Status] = "Draft"` |
| Listed | Status = `"Listed"`, ListedAt = `TODAY()` | `[Status] = "Ready"` |
| Sold | Status = `"Sold"`, SoldAt = `TODAY()` | `[Status] = "Listed"` |

## 7. Screens (UX → Views)
| Screen | Data | Type | Settings |
|---|---|---|---|
| Parts | Parts | Deck | Main image: Photo1, Primary: Title, Secondary: Price. Sort: AddedAt ↓. Group by: Status |
| Ready | Parts_Ready | Deck | for the owner |
| Listed | Parts_Listed | Deck | |
| Sold | Parts_Sold | Deck | |

**Field order in the form (Parts_Form → Column order):** Photo1…Photo10 → Make → Model → YearFrom → YearTo → PartName → Position → OEMNumber → Condition → Price → Fitments → Location → Notes.
Photos come first: the technician shoots first, then fills in the fields while looking at the part.

## 8. Users
**Share** → emails of the owner and the technician. They open the link in the phone browser or in the **AppSheet** app (App Store / Google Play) with their Google account.

## 9. Before the demo
1. Delete the "SAMPLE" rows on all sheets (do not touch the headers).
2. The technician enters 10–15 real parts.
3. Check the title length (≤ 80) and that the photos open.

## After the PoC
eBay API integration: Title → title, Photo1–10 → photos, OEMNumber + Make → Fitment Plus, Fitments → Compatibility, Condition → condition ID. The table structure is already made for it.
