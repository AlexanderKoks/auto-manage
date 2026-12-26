# Mila Auto: site and admin

Public repo. Never commit secrets, personal data, customer data, or links to private docs, sheets and Drive.
Everything in this repo is in English: docs, code, comments, commits and PRs. The only exception is the ES/RU translations of the site itself.

## Where things are
- `platform/`: the live site and admin (Next.js + Payload + Postgres). New work goes here. Read `platform/README.md` first.
- `demo/catalog/`: first parts catalog, reads the Google Sheet. `poc/`: AppSheet and Apps Script prototype. `site/`: HTML mockups. No new features in these three.
- Parts and their photos: the site database (`/admin`) is the only main list. The Google Sheet and AppSheet are retired: do not write to them or build on them.
- `docs/`: research and decisions from December 2026. The code wins where they differ.
- Setup, commands, keys, parts import: `platform/README.md`. Folder map: `README.md`.

## Checks before a PR (in `platform/`)
```bash
npm run typecheck && npm run lint
npm run migrate && npm run test:int && npm run build   # needs a local Postgres
npm run test:e2e                                       # not in CI: run it when pages, forms or the admin change
```
Run `dev`, tests and `migrate` only with a local `DATABASE_URL`. Check the host first, never print the value:
`dev` can push schema changes, and tests create records, change booking settings and add a test admin.

## Migrations
- Change the schema only with `npm run migrate:create <name>`. Commit the `.ts`, the `.json` and `src/migrations/index.ts`, plus the regenerated `payload-types.ts` (`npm run generate:types`).
- Never edit a migration that has been pushed: add a new one.
- Every Vercel build runs migrations and the seed on the live database. The live Vercel project therefore builds only `main`: Preview builds are off (Settings → Build and Deployment → Ignored Build Step). Do not turn them on until Preview has its own database and storage.
- Keep migrations backward compatible: the old code keeps serving the live site while the new build runs. Add first; drop or rename columns in a later PR, after the new code is live.

## Deploy
- Two sites: `staging` builds the test site (own Vercel project and database), `main` builds the live one. Setup and flow: `platform/README.md`, "Deploy".
- Work in a branch and open a PR to `main`, with screenshots of visible changes. New features and migrations go to `staging` first, and Alex checks them on the test site. Merging to `main` deploys to production.
- Never merge `staging` into `main`: merge the feature branch.
- Merge only with Alex's OK for that PR. Exception agreed on 2026-12-21: a small, checked fix may go live without asking. A migration, a new feature, or a change to env, dependencies or access rules is never small.
- After the deploy, open the changed page on the live site and check it.

## Do not
- Push to `main` directly.
- Print, log or paste values from `.env` or Vercel. Names only.
- Edit live data with SQL or scripts. Use `/admin`, or `import:parts` with a dry run first.
- Hardcode domains, keys or ids: they go in `src/lib/env.ts`.
- Publish unconfirmed facts (prices, warranty, reviews) as real. The open list is in `src/components/admin/Attention.tsx`.
