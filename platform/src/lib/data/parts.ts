import 'server-only'
import { cache } from 'react'
import type { Where } from 'payload'
import type { Locale } from '@/i18n/config'
import { payloadClient } from '../payload'

export type PartFilters = { q?: string; make?: string; model?: string; year?: number; page?: number }

/**
 * Public catalog query. overrideAccess:false makes Payload apply the collection's
 * public read rule (only Ready/Listed) and strip staff-only fields.
 */
export const searchParts = cache(async (locale: Locale, f: PartFilters) => {
  const payload = await payloadClient()
  const and: Where[] = []
  if (f.q) {
    and.push({
      or: [
        { title: { like: f.q } },
        { oemNumber: { like: f.q } },
        { partslinkNumber: { like: f.q } },
        { sku: { equals: f.q } },
      ],
    })
  }
  if (f.make) and.push({ or: [{ make: { equals: f.make } }, { 'fitments.make': { equals: f.make } }] })
  if (f.model) and.push({ or: [{ model: { equals: f.model } }, { 'fitments.model': { equals: f.model } }] })
  if (f.year) {
    and.push({
      or: [
        { and: [{ yearFrom: { less_than_equal: f.year } }, { or: [{ yearTo: { greater_than_equal: f.year } }, { yearTo: { exists: false } }] }] },
        { and: [{ 'fitments.yearFrom': { less_than_equal: f.year } }, { 'fitments.yearTo': { greater_than_equal: f.year } }] },
      ],
    })
  }
  return payload.find({
    collection: 'parts',
    locale,
    where: and.length ? { and } : undefined,
    sort: '-updatedAt',
    limit: 24,
    page: f.page ?? 1,
    depth: 1,
    overrideAccess: false,
  })
})

export const getPartBySku = cache(async (sku: string, locale: Locale) => {
  const payload = await payloadClient()
  const res = await payload.find({
    collection: 'parts',
    locale,
    where: { sku: { equals: sku } },
    limit: 1,
    depth: 1,
    overrideAccess: false,
  })
  return res.docs[0] ?? null
})

/** Make → models list for filters, built from public parts only. */
export const getPartFacets = cache(async () => {
  const payload = await payloadClient()
  const res = await payload.find({
    collection: 'parts',
    limit: 1000,
    depth: 0,
    pagination: false,
    select: { make: true, model: true },
    overrideAccess: false,
  })
  const map = new Map<string, Set<string>>()
  for (const p of res.docs) {
    if (!p.make) continue
    if (!map.has(p.make)) map.set(p.make, new Set())
    if (p.model) map.get(p.make)!.add(p.model)
  }
  return [...map.entries()].sort().map(([make, models]) => ({ make, models: [...models].sort() }))
})
