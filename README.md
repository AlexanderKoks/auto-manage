# mila-auto-site: Mila Auto Group (Dallas, TX)

Website and admin for Mila Auto Group: auto service and used parts. Car sales live on a separate site, https://milaautogroup.com, whose code is not here.

## What is where
| Folder | What | State |
|---|---|---|
| [platform/](platform/README.md) | website and admin (Next.js + Payload) | active, https://mila-pilot-taupe.vercel.app |
| [demo/catalog/](demo/catalog/README.md) | first parts catalog, data from a Google Sheet | archive, the old address leads to the new site |
| [poc/](poc/live-site-setup.md) | AppSheet and Google Sheet scripts | archive, not used |
| [site/](site/RECOMMENDATIONS.md) | HTML mockups of the home page | archive |
| [docs/](docs/) | research and decisions | see below |

Rules for working with the code: [CLAUDE.md](CLAUDE.md).

## Documents (December 2026)
- [docs/admin-structure.md](docs/admin-structure.md): admin structure and decisions made
- [docs/brand/README.md](docs/brand/README.md): logo and icons
- [docs/site-audit.md](docs/site-audit.md): audit of milaautogroup.com and the Google presence, priorities
- [docs/ebay-admin-options.md](docs/ebay-admin-options.md): options for a simple admin to list parts on eBay
- [docs/parts-inventory-crm.md](docs/parts-inventory-crm.md): parts inventory (mini CRM), comparison of ready-made tools and a recommendation
- [poc/appsheet-setup-guide.md](poc/appsheet-setup-guide.md): PoC, step-by-step AppSheet setup, with the sheet template `poc/mila-parts-template-v2.xlsx`

## Key facts
- Address: 11310 Plano Rd, Suite C, Dallas, TX 75243
- milaautogroup.com (car sales) runs on the Dealer Essential platform, so some changes there depend on it
