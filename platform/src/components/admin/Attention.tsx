import type { Payload, Where } from 'payload'
import { readiness, PART_CHECKS } from '@/lib/readiness'

/**
 * Admin start screen: "Needs attention". Server component placed before the default dashboard.
 * Counts are live; each row links to the filtered list.
 */

/** Facts that are still [placeholders] on the site. Remove a line once the owner confirms it and it is entered. */
const UNCONFIRMED = [
  ['Public phone number and opening hours', 'Company settings → fill in, then tick "Show real contacts on the site"', 'contacts'],
  ['Facts under the hero: years, warranty, rating, certification', 'Website → Home page → Hero', 'stats'],
  ['Real Google reviews', 'Website → Home page → Reviews', 'reviews'],
  ['Repair warranty terms', 'Services pages'],
  ['Booking time slots and closed days', 'Booking → Time slots'],
  ['Reply time for requests', 'Parts, Finance'],
  ['Partner lenders, example rates, approval time', 'Finance page'],
  ['Used-part grade scale A/B/C', 'Parts → Grade'],
  ['Shipping and returns policy', 'Part pages'],
] as const as readonly (readonly [string, string, string?])[]

const q = (where: Record<string, unknown>) => {
  const p = new URLSearchParams()
  const walk = (o: Record<string, unknown>, pre: string) =>
    Object.entries(o).forEach(([k, v]) => (v && typeof v === 'object' ? walk(v as Record<string, unknown>, `${pre}[${k}]`) : p.set(`${pre}[${k}]`, String(v))))
  walk(where, 'where')
  return `?${p.toString()}`
}

export async function Attention({ payload }: { payload: Payload }) {
  const n = async (collection: 'bookings' | 'leads' | 'parts' | 'vehicles', where: Where) =>
    (await payload.count({ collection, where, overrideAccess: true })).totalDocs

  const [bookings, leads, partDrafts, carDrafts, live, services, settings, home] = await Promise.all([
    n('bookings', { status: { equals: 'New' } }),
    n('leads', { status: { equals: 'New' } }),
    n('parts', { status: { equals: 'Draft' } }),
    n('vehicles', { status: { equals: 'Draft' } }),
    payload.find({ collection: 'parts', where: { status: { in: ['Ready', 'Listed'] } }, limit: 1000, depth: 0, overrideAccess: true, pagination: false }),
    payload.find({ collection: 'services', limit: 200, depth: 0, overrideAccess: true, pagination: false }),
    payload.findGlobal({ slug: 'settings', depth: 0, overrideAccess: true }),
    payload.findGlobal({ slug: 'home-page', depth: 0, overrideAccess: true }).catch(() => null),
  ])
  const done: Record<string, boolean> = {
    contacts: Boolean(settings.contactsConfirmed),
    stats: Boolean(home?.stats?.length),
    reviews: Boolean(home?.reviews?.length),
  }
  const open = UNCONFIRMED.filter(([, , key]) => !key || !done[key])
  const thin = live.docs.filter((d) => readiness(PART_CHECKS, d as unknown as Record<string, unknown>).score < 70).length
  const noPhoto = live.docs.filter((d) => !d.photos?.length).length
  const noPrice = live.docs.filter((d) => d.price == null).length
  const svcNoPhoto = services.docs.filter((d) => !d.image).length

  const rows: [number, string, string, boolean][] = [
    [bookings, 'new service bookings', `/admin/collections/bookings${q({ status: { equals: 'New' } })}`, true],
    [leads, 'new requests (parts, cars, finance, questions)', `/admin/collections/leads${q({ status: { equals: 'New' } })}`, true],
    [noPhoto, 'parts on the site without photos', `/admin/collections/parts${q({ status: { in: 'Ready,Listed' } })}`, true],
    [noPrice, 'parts on the site without a price (shown as "$[XX]")', `/admin/collections/parts${q({ status: { in: 'Ready,Listed' } })}`, true],
    [thin, 'parts on the site less than 70% complete (see "Missing" in each part)', `/admin/collections/parts${q({ status: { in: 'Ready,Listed' } })}`, false],
    [partDrafts, 'part drafts not on the site yet', `/admin/collections/parts${q({ status: { equals: 'Draft' } })}`, false],
    [carDrafts, 'car drafts', `/admin/collections/vehicles${q({ status: { equals: 'Draft' } })}`, false],
    [svcNoPhoto, 'services without a photo', '/admin/collections/services', false],
  ]

  const box: React.CSSProperties = { border: '1px solid var(--theme-elevation-150)', padding: '20px 24px', marginBottom: 24, background: 'var(--theme-elevation-0)' }
  const h: React.CSSProperties = { margin: '0 0 12px', fontSize: 18 }
  return (
    <div style={{ marginBottom: 32 }}>
      <div style={box}>
        <h2 style={h}>Needs attention</h2>
        <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {rows.map(([count, label, href, urgent]) => (
            <li key={label} style={{ display: 'flex', gap: 14, alignItems: 'baseline', padding: '7px 0', borderTop: '1px solid var(--theme-elevation-100)', opacity: count ? 1 : 0.5 }}>
              <b style={{ minWidth: 34, fontSize: 18, color: count && urgent ? '#E1141C' : 'inherit' }}>{count}</b>
              {count ? <a href={href}>{label}</a> : <span>{label}</span>}
            </li>
          ))}
        </ul>
      </div>
      <div style={box}>
        <h2 style={h}>Not confirmed yet</h2>
        <p style={{ margin: '0 0 10px', opacity: 0.75 }}>The site shows these in [brackets] until the owner confirms them.</p>
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          {open.map(([what, where]) => (
            <li key={what} style={{ padding: '3px 0' }}>
              <b>{what}</b> <span style={{ opacity: 0.65 }}>· {where}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
