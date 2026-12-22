# Audit of the Mila Auto Group website and online presence

Date: December 5, 2026. Sources: milaautogroup.com (pages Home, Service, About, Finance, Contact, vehicle page /vdp/2239, robots.txt, sitemap.xml), Google Maps, BBB, iSeeCars.

> NOT verified precisely: mobile Core Web Vitals (the Google PageSpeed API was over quota) and the mobile layout on a real phone. Run it by hand at https://pagespeed.web.dev, it takes 2 minutes.

## Short conclusion

The site is technically fine (fast, server-rendered, responsive), but **the business loses customers in Google Maps, not on the site**: the auto service is practically invisible in local search, and the company details contradict each other. These are the cheapest and most profitable fixes.

Second: the site has no measurement (no GA4 / pixel), no online service booking, and says nothing about body repair and parts sales, although these are real lines of business.

## Current state (facts)

| Item | Value |
|---|---|
| Platform | Dealer Essential (Next.js, Azure Blob for photos) |
| Cars in stock | 13 (prices about $4,150–$28,150, "fees included") |
| Google profile | "Mila Auto Group", 5.0 ★, **9 reviews**, **3 photos**, only category "Used car dealer" |
| Phone on the site | (469) 587-7645 |
| Phone in Google | **(214) 430-1648**, a different one |
| BBB | Name "Mila Auto Repair" (alt. Mila Auto Group), rating A, not accredited, 1 complaint in 3 years |
| Analytics | No GA4/GTM found, no Meta Pixel. PostHog and Cloudflare Insights are present (probably the platform's; the owner may have no access) |
| Speed (desktop browser, home) | TTFB ~0.7 s, load ~1.4 s, 49 requests, ~2.3 MB |
| Structure | Home has an H1; Service has none. Viewport meta is present |
| Schema.org | Vehicle pages have JSON-LD; home has none (no LocalBusiness/AutoDealer/AutoRepair) |
| Canonical | On none of the checked pages |

## Nearby competitors (Google Maps, December 5, 2026)

**Used car dealers** near 11310 Plano Rd: Apple Auto Sale 4.8 (166), Traditional Autos 4.6 (844), Select City Cars 4.8 (597), DFW Auto Choice 4.4 (204), Affordable Auto Sales 4.8 (120). Mila: 5.0 (9). The best rating, but 15–90 times fewer reviews, and Google gives the count a lot of weight.

**Auto repair** near the same address: Mila **did not appear in the results** at all. At the top: Anteneh Auto (same address, 11310 Plano Rd!) 4.9 (36), Peque's 4.8 (131), BMY 5.0 (70), BN Automotive 4.7 (98, has "Book online"), Only4 Auto Care 4.7 (300, paid ad).

## Problems by priority (impact on revenue / effort)

### P1: do in the first week (almost free, biggest effect)

1. **Google Business Profile: add service categories.** Now it is only "Used car dealer", so the company does not show for "auto repair / brake repair / body shop near me". Add the secondary categories "Auto repair shop", "Auto body shop" (if you really do body work; reviews mention it), "Brake shop", "Oil change service". Fill in the service list and description, add 20–30 photos (now 3), post weekly.
   - An alternative worth discussing: a separate profile for the service. Google allows it only if the service has its own sign/entrance/hours; otherwise there is a risk of suspension. One profile with several categories is most likely the better way.
2. **One NAP (name, address, phone).** One phone on the site, another in Google, another name in BBB. This lowers Google's trust and confuses customers. Decide which number is the main one and align it everywhere (site, Google, BBB, Yelp, CarGurus, Facebook). If two numbers are intentional (sales vs service), label them clearly.
3. **A system for collecting reviews.** A short Google review link by SMS after every sale and every repair. Goal: 50+ reviews in 3–4 months. Reply to every review.
4. **Connect analytics.** GA4 + Google Tag Manager + call tracking (tel: clicks) and form submissions. Without it no other improvement can be measured. Ask Dealer Essential whether custom code can be added.

### P2: first month (noticeable effect on conversion)

5. **The Service page does not sell.** No booking form, no online booking, no "from" prices, no shop photos, no body repair and diagnostics as separate services. Add: a "Book" button (form or external booking), a "Text us" button, "from $" prices for popular services, a work warranty, photos.
6. **Separate pages for services** ("Brake repair Dallas 75243", "Auto body repair Lake Highlands" and so on) are the main SEO lever for the service. It depends on whether the platform allows custom pages. If not, that is an argument for a separate service landing page (see "Architecture question").
7. **Parts sales are not mentioned anywhere.** Add a section/link to the eBay store.
8. **Vehicle pages:** descriptions are generic, with hashtags; the data has a contradiction (2022 Acura MDX: Drive type FWD, but 4WD/AWD in the options); no Carfax/AutoCheck report; "Optional" is empty. For used cars after repair, an honest "what we repaired" block + photos is a strong trust argument and sets you apart from competitors.
9. **Inventory syndication.** iSeeCars shows 0 listings and an "N/A" rating. Check that the feed reaches CarGurus, Cars.com, Facebook Marketplace, Autotrader.

### P3: technical SEO (through platform support)

10. **A duplicate of the site at milaautogroup.azurewebsites.net is indexed by Google**, and there are no canonical tags. Ask Dealer Essential to close the duplicate (301 or noindex) and add canonicals.
11. sitemap.xml points to `milaautogroup.com/home` (a duplicate of home) and without www. Minor, but fix it.
12. The home meta description is about 420 characters (Google cuts it at about 155) and generic. No schema.org AutoDealer/AutoRepair on home.
13. On home, 9 of 49 images have no alt; the Service page has no H1.
14. No social links or email on the site.
15. Hypothesis (not verified): the 75243 / Forest Ln area has a large share of Spanish-speaking residents. A Spanish version of the key pages and a Spanish-speaking contact could bring a noticeable gain. Check it against calls/customers.

## Architecture question: stay on Dealer Essential?

Recommendation: **stay for now.** The platform gives inventory, photos, financing and syndication; rewriting that is expensive and brings no quick money. The scalable path:
- Dealer Essential = the car showcase.
- Google Business Profile = the main channel for the service (P1).
- If the platform does not allow custom SEO pages and analytics, build a separate light landing page for the auto service on a subdomain (for example service.milaautogroup.com) with online booking. It can share a backend with the future parts admin.

A decision about an own site makes sense after 1–2 months of analytics, once there are numbers for calls and requests.

## To clarify with the owner
- Which phone is the main one, and where does the second one ring?
- Do you officially do body repair?
- Is there access to the Dealer Essential admin, and what does it allow (custom code, custom pages)?
- Who owns the Google Business Profile now (manager access)?
- How many cars/repairs/parts a month now, to estimate the effect?
