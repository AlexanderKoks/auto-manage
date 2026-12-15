import 'server-only'
import { cache } from 'react'
import type { Locale } from '@/i18n/config'
import { payloadClient } from '../payload'

export const listServices = cache(async (locale: Locale) => {
  const payload = await payloadClient()
  const res = await payload.find({
    collection: 'services',
    locale,
    where: { published: { equals: true } },
    sort: 'order',
    limit: 100,
    depth: 1,
    overrideAccess: false,
  })
  return res.docs
})

export const getService = cache(async (slug: string, locale: Locale) => {
  const payload = await payloadClient()
  const res = await payload.find({
    collection: 'services',
    locale,
    where: { slug: { equals: slug }, published: { equals: true } },
    limit: 1,
    depth: 1,
    overrideAccess: false,
  })
  return res.docs[0] ?? null
})
