import 'server-only'
import { cache } from 'react'
import type { Locale } from '@/i18n/config'
import { payloadClient } from '../payload'

export const getSettings = cache(async (locale: Locale) => {
  const payload = await payloadClient()
  return payload.findGlobal({ slug: 'settings', locale, depth: 0 })
})
