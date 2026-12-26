import type { Endpoint } from 'payload'
import sharp from 'sharp'
import { hasRole, isAdmin } from '../access/roles'
import { env } from '../lib/env'
import { addDays, isDay, shopInstant, shopTime } from '../lib/booking/time'
import { buildEbayListingsCsv, checkStart, toEbayPart } from '../lib/ebay'

/** "2027-01-12T12:00" in Dallas time → the instant; empty → in 7 days at noon. */
const startFrom = (value: string | null) => {
  if (!value) return shopInstant(addDays(shopTime(new Date()).day, 7), '12:00')
  const [day, time] = value.split('T')
  return isDay(day) && /^([01]\d|2[0-3]):[0-5]\d$/.test(time ?? '') ? shopInstant(day, time) : new Date(NaN)
}

/**
 * GET /api/parts/ebay-listings → CSV of scheduled listings for Seller Hub → Reports → Uploads.
 * ?start=YYYY-MM-DDTHH:mm in Dallas time (default: in 7 days at noon), ?status=Ready (default; also Listed, Draft),
 * ?ids=1,2,3 for chosen parts, ?format=json for a summary.
 * Parts already on eBay (link filled in, or "Already uploaded to eBay" ticked) are left out unless ?includeListed=1:
 * a second upload would create a duplicate listing.
 */
export const ebayListingsEndpoint: Endpoint = {
  path: '/ebay-listings',
  method: 'get',
  handler: async (req) => {
    if (!isAdmin(req.user) && !hasRole(req.user, 'parts-editor')) return Response.json({ error: 'Forbidden' }, { status: 403 })
    const q = req.searchParams
    const start = startFrom(q.get('start'))
    const problem = checkStart(start)
    if (problem) return Response.json({ error: problem }, { status: 400 })
    const status = q.get('status') || 'Ready'
    const ids = (q.get('ids') ?? '').split(',').map((s) => s.trim()).filter(Boolean)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Payload where clause
    const and: any[] = [ids.length ? { id: { in: ids } } : { status: { equals: status } }]
    if (!q.get('includeListed'))
      and.push(
        { or: [{ ebayUrl: { exists: false } }, { ebayUrl: { equals: '' } }] },
        { or: [{ ebayUploaded: { exists: false } }, { ebayUploaded: { equals: false } }] },
      )
    const [res, settings] = await Promise.all([
      req.payload.find({ collection: 'parts', where: { and }, depth: 0, limit: 1000, sort: 'sku', locale: 'en', req }),
      req.payload.findGlobal({ slug: 'settings', depth: 0, req }),
    ])
    const postalCode = settings.address?.zip?.trim()
    if (!postalCode) return Response.json({ error: 'Fill in the ZIP code in Company settings: eBay needs it.' }, { status: 400 })
    const { csv, exported, skipped } = buildEbayListingsCsv(res.docs.map(toEbayPart), {
      photoUrl: (id) => `${env.SITE_URL}/api/media/${id}/ebay.jpg`,
      start,
      postalCode,
    })
    if (q.get('format') === 'json') return Response.json({ status, found: res.docs.length, exported, skipped, start: start.toISOString() })
    // Date, time and part count in the name: eBay may refuse a file whose name was uploaded before.
    const stamp = new Date().toISOString().slice(0, 16).replace('T', '-').replace(':', '')
    return new Response(csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="ebay-listings-${stamp}-${exported}.csv"`,
        'Cache-Control': 'no-store',
      },
    })
  },
}

/**
 * GET /api/media/:id/ebay.jpg → the photo as a JPEG (longest side 1600 px). Our uploads are stored as WebP,
 * and eBay's bulk upload asks for JPG photo URLs. Media is public anyway (Media access: read = anyone).
 */
export const ebayPhotoEndpoint: Endpoint = {
  path: '/:id/ebay.jpg',
  method: 'get',
  handler: async (req) => {
    const id = String(req.routeParams?.id ?? '')
    if (!/^\d+$/.test(id)) return new Response('Not found', { status: 404 })
    const doc = await req.payload.findByID({ collection: 'media', id, depth: 0, disableErrors: true, req }).catch(() => null)
    if (!doc?.url) return new Response('Not found', { status: 404 })
    const src = await fetch(new URL(doc.url, env.SITE_URL))
    if (!src.ok) return new Response('Not found', { status: 404 })
    const jpeg = await sharp(Buffer.from(await src.arrayBuffer()))
      .rotate()
      .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: 88, mozjpeg: true })
      .toBuffer()
    return new Response(new Uint8Array(jpeg), {
      headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=86400, s-maxage=2592000' },
    })
  },
}
