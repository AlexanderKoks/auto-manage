/**
 * Pilot seed: admin user, business settings, services (EN/ES/RU) and the real parts batch
 * from seed-data/data/sheet-snapshot.json (photos in seed-data/img).
 *
 * Run:  npm run seed            (uses .env; with S3_* set, photos go to R2)
 * Safe to re-run: existing records (by email / slug / sku) are skipped.
 */
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { getPayload } from 'payload'
import config from '../payload.config'
import { services } from './services'

const dirname = path.dirname(fileURLToPath(import.meta.url))
// Copy of demo/catalog data + photos, kept inside platform/ so hosted builds (Vercel root = platform) can seed.
const DEMO = path.resolve(dirname, '../../seed-data')

type SnapPart = Record<string, string | number>
type SnapFit = { PartID: string; Make: string; Model: string; YearFrom: string | number; YearTo: string | number; Notes: string }

const num = (v: unknown) => (v === '' || v == null ? undefined : Number(v))

async function run() {
  const payload = await getPayload({ config })
  const log = (m: string) => payload.logger.info(`[seed] ${m}`)

  // 1. Admin user
  const email = process.env.SEED_ADMIN_EMAIL
  const password = process.env.SEED_ADMIN_PASSWORD
  if (email && password) {
    const found = await payload.find({ collection: 'users', where: { email: { equals: email } }, limit: 1 })
    if (!found.docs.length) {
      await payload.create({ collection: 'users', data: { email, password, name: 'Pilot admin', roles: ['admin'] } })
      log(`admin ${email} created`)
    }
  } else log('SEED_ADMIN_EMAIL/PASSWORD not set: no admin user created')

  // 2. Settings (placeholders) only on first run, so admin edits survive re-deploys
  const current = await payload.findGlobal({ slug: 'settings' })
  if (!current.phone) await payload.updateGlobal({
    slug: 'settings',
    data: {
      businessName: 'Mila Auto Group',
      phone: '(469) 587-7645',
      hours: [
        { days: 'Mon–Fri', open: '09:00', close: '18:00' },
        { days: 'Sat', open: '10:00', close: '16:00' },
        { days: 'Sun', closed: true },
      ],
    },
  })
  log('settings ensured (hours and phone are PLACEHOLDERS)')

  // 3. Services, English first, then translations
  for (const s of services) {
    const exists = await payload.find({ collection: 'services', where: { slug: { equals: s.slug } }, limit: 1 })
    const old = exists.docs[0]
    if (old) {
      // Backfill the fields added with the services redesign (2026-12-17); never overwrite what an editor filled in
      if (old.signs?.length) continue
      for (const l of ['en', 'es', 'ru'] as const) {
        const cur = l === 'en' ? old : await payload.findByID({ collection: 'services', id: old.id, locale: l })
        await payload.update({
          collection: 'services',
          id: old.id,
          locale: l,
          data: {
            ...(l === 'en' ? { category: s.category } : {}), // the column default is 'repair', so set it on this first backfill
            ...(!cur.timeText && s[l].time ? { timeText: s[l].time } : {}),
            signs: (s[l].signs ?? []).map((item) => ({ item })),
          },
        })
      }
      continue
    }
    const doc = await payload.create({
      collection: 'services',
      locale: 'en',
      data: {
        title: s.en.title,
        slug: s.slug,
        summary: s.en.summary,
        category: s.category,
        bookingMode: s.category === 'body' ? 'inspection' : 'dropoff',
        timeText: s.en.time,
        priceFrom: s.priceFrom,
        durationMin: s.durationMin,
        order: s.order,
        includes: s.en.includes.map((item) => ({ item })),
        signs: (s.en.signs ?? []).map((item) => ({ item })),
      },
    })
    for (const l of ['es', 'ru'] as const) {
      await payload.update({
        collection: 'services',
        id: doc.id,
        locale: l,
        data: { title: s[l].title, summary: s[l].summary, timeText: s[l].time, includes: s[l].includes.map((item) => ({ item })), signs: (s[l].signs ?? []).map((item) => ({ item })) },
      })
    }
  }
  log(`${services.length} services ensured`)

  // 4. Parts from the catalog snapshot (real batch only)
  const snapPath = path.join(DEMO, 'data/sheet-snapshot.json')
  if (!fs.existsSync(snapPath)) return log(`snapshot not found at ${snapPath}, parts skipped`)
  const snap = JSON.parse(fs.readFileSync(snapPath, 'utf8')) as { parts: SnapPart[]; fitments: SnapFit[] }
  const real = snap.parts.filter((p) => String(p.IsDemo).toUpperCase() !== 'TRUE')

  const upload = async (rel: string, alt: string) => {
    const file = path.join(DEMO, rel)
    if (!rel || !fs.existsSync(file)) return undefined
    const m = await payload.create({ collection: 'media', data: { alt }, filePath: file })
    return m.id
  }

  for (const p of real) {
    const sku = String(p.SKU)
    const exists = await payload.find({ collection: 'parts', where: { sku: { equals: sku } }, limit: 1, overrideAccess: true })
    if (exists.docs.length) continue
    const title = String(p.Title)
    const photos: number[] = []
    for (let i = 1; i <= 10; i++) {
      const id = await upload(String(p[`Photo${i}`] ?? ''), `${title} photo ${i}`)
      if (id) photos.push(id)
    }
    const diagram = await upload(String(p.DiagramURL ?? ''), `${title} location diagram`)
    const status = String(p.Status) === 'Ready' || String(p.Status) === 'Listed' ? String(p.Status) : 'Draft'
    await payload.create({
      collection: 'parts',
      data: {
        sku,
        status: status as 'Ready',
        make: String(p.Make),
        model: String(p.Model),
        yearFrom: num(p.YearFrom) ?? 0,
        yearTo: num(p.YearTo),
        partName: String(p.PartName),
        position: String(p.Position || '') || undefined,
        oemNumber: String(p.OEMNumber || '') || undefined,
        partslinkNumber: String(p.PartslinkNumber || '') || undefined,
        manufacturer: String(p.Manufacturer || '') || undefined,
        condition: (['New', 'Used', 'Remanufactured'].includes(String(p.Condition)) ? p.Condition : 'Used') as 'Used',
        price: num(p.Price),
        photos,
        diagram,
        fitments: snap.fitments
          .filter((f) => f.PartID === p.PartID)
          .map((f) => ({ make: f.Make, model: f.Model, yearFrom: num(f.YearFrom), yearTo: num(f.YearTo), notes: f.Notes || undefined })),
      },
    })
    log(`part ${sku} (${photos.length} photos)`)
  }
  log('done')
}

// Top-level await: `payload run` exits as soon as the import resolves.
await run()
