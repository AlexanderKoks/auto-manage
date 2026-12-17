import 'server-only'
import { cache } from 'react'
import type { Where } from 'payload'
import type { Locale } from '@/i18n/config'
import { payloadClient } from '../payload'

export type PartSort = 'new' | 'price' | '-price'
export type PartFilters = {
  q?: string
  make?: string
  model?: string
  year?: number
  category?: string
  conditions?: string[]
  priceMin?: number
  priceMax?: number
  sort?: PartSort
  page?: number
}

const SORTS: Record<PartSort, string> = { new: '-updatedAt', price: 'price', '-price': '-price' }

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
  if (f.category) and.push({ category: { equals: f.category } })
  if (f.conditions?.length) and.push({ condition: { in: f.conditions } })
  if (f.priceMin != null) and.push({ price: { greater_than_equal: f.priceMin } })
  if (f.priceMax != null) and.push({ price: { less_than_equal: f.priceMax } })
  return payload.find({
    collection: 'parts',
    locale,
    where: and.length ? { and } : undefined,
    sort: SORTS[f.sort ?? 'new'],
    limit: 12,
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

/** Filter options with counts (make → models, categories, conditions), built from public parts only. */
export const getPartFacets = cache(async () => {
  const payload = await payloadClient()
  const res = await payload.find({
    collection: 'parts',
    limit: 1000,
    depth: 0,
    pagination: false,
    select: { make: true, model: true, category: true, condition: true },
    overrideAccess: false,
  })
  const map = new Map<string, Set<string>>()
  const cats = new Map<string, number>()
  const conds = new Map<string, number>()
  for (const p of res.docs) {
    if (p.category) cats.set(p.category, (cats.get(p.category) ?? 0) + 1)
    if (p.condition) conds.set(p.condition, (conds.get(p.condition) ?? 0) + 1)
    if (!p.make) continue
    if (!map.has(p.make)) map.set(p.make, new Set())
    if (p.model) map.get(p.make)!.add(p.model)
  }
  return {
    total: res.docs.length,
    makes: [...map.entries()].sort().map(([make, models]) => ({ make, models: [...models].sort() })),
    categories: cats,
    conditions: conds,
  }
})

/** Other public parts of the same category, for "more in stock". */
export const relatedParts = cache(async (locale: Locale, id: number, category?: string | null) => {
  const payload = await payloadClient()
  const res = await payload.find({
    collection: 'parts',
    locale,
    where: { and: [{ id: { not_equals: id } }, ...(category ? [{ category: { equals: category } }] : [])] },
    sort: '-updatedAt',
    limit: 4,
    depth: 1,
    overrideAccess: false,
  })
  if (res.docs.length >= 4 || !category) return res.docs
  const more = await payload.find({
    collection: 'parts',
    locale,
    where: { and: [{ id: { not_in: [id, ...res.docs.map((d) => d.id)] } }] },
    sort: '-updatedAt',
    limit: 4 - res.docs.length,
    depth: 1,
    overrideAccess: false,
  })
  return [...res.docs, ...more.docs]
})
