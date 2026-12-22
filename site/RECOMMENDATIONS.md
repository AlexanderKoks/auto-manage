# Mila Auto home page: what was applied and where it comes from (December 2026)

File: `index.html` (one file, no frameworks, opens with a double click).
Restyling: the `DESIGN TOKENS` block at the top of `<style>` (colors, fonts, radii).
Connecting data and forms: the `CONFIG` block at the top of `<script>`.

## Key numbers (with a reliability estimate)

| Fact | Source | Reliability |
|---|---|---|
| 60% of used car buyers visit dealer sites, 77% third-party sites (Cars.com, AutoTrader and others); 4.8 sites on average | [Cox Automotive Car Buyer Journey 2025, press release](https://www.coxautoinc.com/wp-content/uploads/2026/01/2025-Cox-Automotive-Car-Buyer-Journey-Press-Release.pdf) | High (large survey) |
| 48% want to apply for credit online, 33% actually do; 63% want a mix of online + dealer, only 7% bought fully online | Cox, same source | High |
| Used car listings with real photos bring a lead about 40% more often | [Dealer.com — Real Photos Equal Real Leads](https://www.dealer.com/?p=69909) | Medium: a website vendor, internal data from 2017–2020 |
| 87% consider a 360° view important; 9 of 10 would rather buy from a dealer with at least one online tool | [Autotrader B2B — 5 VDP best practices](https://b2b.autotrader.com/resources/5-vdp-best-practices/) | Medium: Cox/Autotrader, marketing |
| 3–5 main CTAs on a vehicle card, no more; payment calculator, trade-in and pre-approval right on the site; site prices = advertised prices; short credit forms | [Digital Dealer — 10 strategies of top-100 dealer sites](https://digitaldealer.com/news/10-strategies-separating-high-performing-dealership-websites-from-the-pack/168591/) | Medium: an expert article |
| 55% of dealer service customers and 43% of independent shop customers prefer online booking; 60% / 46% consider it important when choosing | [Cox 2025 Fixed Ops & Ownership Study](https://www.coxautoinc.com/retail/resources/ownership-study/) (through a [summary](https://schedulingkit.com/statistics/auto-repair-industry-statistics)) | High |
| Only 47% of independent shops have online booking (53% do not), a competitive advantage | Ratchet+Wrench / AutoZone 2026 State of the Market, through a [sponsored article by AutoLeap](https://www.ratchetandwrench.com/sponsored/article/55390185/autoleap-what-the-53-of-shops-without-online-scheduling-are-losing-per-bay-per-month) | Medium (the number is industry-wide, the article is an ad; I do NOT use their "$1,400 per month per bay" estimate) |
| 68% of service customers want updates by SMS, 16% by phone call | [J.D. Power 2024 CSI](https://www.jdpower.com/business/press-releases/2024-us-customer-service-index-csi-study) | High, but the sample is owners of cars 1–3 years old |
| 40% leave if a page takes more than 3 s to load; bounced sessions are 2.5 s slower on average | [Think with Google / SOASTA 2016](https://business.google.com/ca-en/think/marketing-strategies/mobile-page-speed-load-time/) | Medium: old data (2016), but the direction is confirmed. The often quoted "53%" is another study from the same year |
| Only 4% never read reviews; Google is the main review site; 63% expect an owner's reply within a week | [BrightLocal Local Consumer Review Survey 2025](https://www.brightlocal.com/learn/local-consumer-review-survey-2025/) | High |
| Dallas County: 42.3% Hispanic or Latino, 42.9% speak a language other than English at home | [US Census QuickFacts](https://www.census.gov/quickfacts/dallascountytexas) | High → Spanish is required, not "later" |
| Google removed rich results for car markup (Car) in September 2025 | [Google Search Central changelog](https://developers.google.cn/search/docs/appearance/structured-data/vehicle-listing?hl=en) | High → do not count on car markup; use AutoDealer+AutoRepair and work on Google Business Profile / Vehicle Ads |
| The FTC CARS Rule was struck down by the 5th Circuit (January 2025) | [Holland & Knight](https://hklaw.com/en/insights/publications/2025/02/fifth-circuit-strikes-down-ftcs-auto-retail-scam-rule) | High. The general FTC truth-in-advertising rules and Texas law still apply, so fees are disclosed anyway |

## What of this is on the page

1. **Three intents on the first screen** (buy / repair / parts): the business has three audiences, and none of them should have to search for their section.
2. **The main difference in the headline**: "repaired in our own shop" + a "Repair report" badge on every car. A regular used car dealer does not have this.
3. **Vehicle cards**: real price, sample monthly payment with a disclaimer, number of photos, 2 CTAs (availability + SMS with ready text).
4. **Transparent price**: in the trust line, in "Why us" and in the FAQ: 6.25% tax, title, doc fee.
5. **Pre-approval** with a short form (4 fields, no SSN) + a link to the full Dealer Essential application (kept, as decided in option C).
6. **Trade-in** by VIN/plate.
7. **Online service booking**: service, date, time slots, SMS confirmation; "from $" prices.
8. **Parts**: search leads to the existing catalog (`/parts/`), plus a "we will find it for you" form.
9. **Google reviews + FAQ + map/hours/directions**.
10. **Mobile bottom bar**: Call / SMS / Cars / Book.
11. **EN / ES / RU**, SMS consent (TCPA wording), accessibility (ARIA tabs, focus, buttons ≥ 44–48px, dark theme), speed (no JS frameworks, map loads on click, lazy photos).
12. **One lead endpoint** (`CONFIG.leadEndpoint`) for all forms + a `lead_submit` event for GA4.

## What to fill in before publishing (placeholders now)

- Phone: the site has (469) 587-7645, Google has (214) 430-1648; one is needed.
- Opening hours, service prices, exact doc fee: from the owner.
- Real reviews (only genuine ones, from Google) and real car photos (20+ per car recommended).
- Whether there is a warranty, ITIN programs, "buy here pay here": I wrote ITIN in the text as an assumption, remove it if it is not true.
- eBay / social links.

## Where I disagree with a "single page" approach

One page is not enough for SEO and ads: every car, every service and every language should have its own URL (`/cars/2016-mercedes-c300-123`, `/es/servicio/frenos`). This file is the home page and a design system for the other pages. The JS language switch is only for the prototype; in production these are separate URLs with hreflang (already set in `<head>`).
