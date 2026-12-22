# Mila Auto Group admin: structure and smart content entry

> Written on December 17–18, 2026. Since December 21 the site has no financing or car sales section, and Vehicles in the admin are donor cars. Sections 1–4 describe the plan before those decisions.

Plan for review, 2026-12-17. Site: Next.js + Payload 3 (`platform/`).

## 1. What was wrong

1. **Most site texts cannot be changed in the admin.** Home, services, catalog, booking, financing: headings, badges, steps and FAQ are hardcoded (`src/i18n/*.ts`). Changing a phrase needs a developer.
2. **Settings are one pile.** `Settings` holds contacts, booking slots and the technical coordinates of the car wheels on the home page.
3. **The admin menu is in random order:** Service, Sales, Parts, Vehicles, Content, Settings. Requests (checked every day) are spread over two groups.
4. **Everything is in English** with almost no hints. A staff member who speaks Russian or Spanish will get lost.
5. **Three languages are filled in by hand.** Every translatable field has to be entered three times, or the ES/RU version is empty.
6. **It is not visible what is incomplete.** A part without a photo and price, or a service without a description, looks the same in the list as a finished one.
7. **Temporary data in [brackets]** (phone, hours, warranty, banks) is scattered over the code. There is no single "confirm with the owner" list.

## 2. New menu structure

Ordered by frequency of use: what is checked every day is on top.

| Group | What is inside | Who uses it |
|---|---|---|
| **Inbox** | Service bookings, Requests (part, car, financing, general question) | Manager, every day |
| **Stock** | Parts, Vehicles (for sale and donors), Photos and files | Whoever photographs and lists parts |
| **Website** | Pages (Home, Services, Catalog, Financing, Booking), Services, FAQ, Reviews, Announcement at the top of the site | Owner, marketing |
| **Company** | Company details (name, phones, address, hours, social links), Booking settings (slots, days off), Financing settings (banks, sample rates, response time) | Owner, rarely |
| **System** | Users and roles, Design (home page car and its wheels), Integrations (eBay, SMS later) | Admin |

Principles:
- **One fact in one place.** The phone and hours are entered once in "Company details" and appear in the header, footer, booking page, financing and Google markup.
- **Each site page = its own section in "Pages"** with the same blocks as on the site, top to bottom (first screen, badges, steps, FAQ, call to action). An empty field = the default text from the code, so the site never breaks.
- **Technical fields are hidden** from everyone except the admin.

## 3. Smart entry

### 3.1 Admin home: "Needs attention"
Instead of an empty welcome screen:
- new requests and bookings for today, with a "call / mark" button;
- parts and vehicles in draft, without a photo or a price;
- fields not translated to ES/RU;
- a list of unconfirmed facts (everything in [brackets]) with a "confirm" button.

### 3.2 Record readiness
Each record gets a readiness percentage, shown as a list column and a checklist on the side:
- **Part:** 4+ photos, price, OEM number, fitment, condition, description.
- **Vehicle:** VIN, 10+ photos, price, mileage, description, link to the credit application.
- **Service:** photo, "from" price, what is included, symptoms, FAQ, all 3 languages.

Only a record with the minimum set can be published (for a part: photo, price, make, model, years). The rest is highlighted but does not block.

### 3.3 Autofill (free)
- **VIN → vehicle.** Enter a VIN, and the free NHTSA vPIC service fills in year, make, model, trim and engine. A part from a donor car works the same way through the "donor vehicle".
- **The part title** already builds itself (up to 80 characters, for eBay); the **category** is also guessed from the name.
- **The SKU** is generated (last 6 characters of the VIN + part code + number).
- **Description from a template:** "{Year} {Make} {Model} {Part} {Side}. Condition: … Removed from a car with … miles", editable afterwards.
- **Photos:** sizes and compression are automatic (already done); the alt text comes from the title.
- **Defaults:** condition "Used", quantity 1, status "Draft".

### 3.4 AI help (paid, needs approval)
- **One-click translation.** Write in one language, the "Translate" button fills in the other two and marks the field "check". Options: DeepL Free (up to 500 thousand characters a month for free, needs an account) or the Claude API (cents per record).
- **Photo recognition.** Upload a photo of the part, and AI suggests the name and side and reads the number from the label. A person confirms.
- **Service texts and descriptions.** A draft description from the record's fields, edited by a person.

### 3.5 Roles
- **Owner:** everything.
- **Manager:** inbox, website, stock (no deleting, no system).
- **Stock/mechanic:** only parts, vehicles and photos.
- Each user has their own admin language: Russian, Spanish or English (Payload supports this).

## 4. Stages

**Stage 1, free (1–2 rounds):**
1. New grouped menu, labels and hints in 3 languages, admin language per user.
2. "Company details" as the only source of phone, address and hours; split Settings into Company, Booking, Financing, Design.
3. Home page texts in the admin (then one page at a time).
4. The "Needs attention" admin home and readiness percentages in lists.
5. VIN decoding through NHTSA, part description template.
6. List of unconfirmed facts.

**Stage 2, needs approval of the cost:** one-click translation, photo recognition.

**Stage 3:** quick part entry from a phone ("photo, price, done") and export to eBay (see `ebay-admin-options.md`).

## 5. Alex's decisions (2026-12-17)
- The admin is in English only, users cannot switch the language. It does not matter who fills it in.
- One-click translation is not connected for now (stage 2 postponed).

## 6. Done in stage 1 (first round)
- Menu: Inbox (Bookings, Leads), Stock (Parts, Vehicles, Media), Website (Services), Company (Company settings), System (Users). Each section has a description.
- Company settings are split into the tabs Company / Booking / Website / Design. The data structure in the database did not change.
- `Ready %` and `Missing` for parts, vehicles and services (`src/lib/readiness.ts`). The fields are computed on read and not stored in the database.
- A part (Ready/Listed) or vehicle (Available/Pending) cannot go on the site without a photo and a price when a staff member saves it. The seed and scripts are not blocked.
- Start screen `Needs attention` and the list `Not confirmed yet` (`src/components/admin/Attention.tsx`). Unconfirmed facts are in the `UNCONFIRMED` list.
- `Decode VIN` button for vehicles (`src/components/admin/VinDecode.tsx`), free NHTSA vPIC straight from the browser. It fills in only empty fields.

Next in stage 1: page texts in the admin (starting with home), one source of phone and hours for all pages, part description template.

## 7. Done in stage 1 (second round, 2026-12-18)
- Checked in the live admin: menu, `Needs attention` screen, `Ready %` column, no publishing without a price (saving is blocked with a clear error), `Decode VIN` (2003 Honda Accord EX-V6 from a test VIN), settings tabs.
- Users moved to the Company group, the System group is gone. Menu order: Inbox, Stock, Website, Company.
- **Website → Home page:** home page texts by block (Hero, Services & how it works, Reviews, Visit & final call). Fields are optional: an empty field = the built-in text, shown in grey inside the field. Each language has its own value. If ES/RU are empty, the built-in ES/RU text is shown, not the English one from the admin. The `Placeholder` badge under the facts disappears once the facts are filled in.
- **Company settings → "Show real contacts on the site":** one switch for the phone and hours on the whole site (header, footer, home, services, parts, booking, financing). While it is off, the site shows placeholders and gives no call links.
- `Needs attention` has a new line "parts on the site without a price". "Not confirmed yet" items disappear by themselves once contacts, facts and reviews are filled in.
- A new part gets an English description from a template if none was written.

Next: texts of the other pages (Services, Parts, Finance, Book) in the admin the same way, as needed.
