import 'server-only'
import { cache } from 'react'
import type { Locale } from '@/i18n/config'
import { payloadClient } from '../payload'

export const getSettings = cache(async (locale: Locale) => {
  const payload = await payloadClient()
  return payload.findGlobal({ slug: 'settings', locale, depth: 0 })
})

/** Frames for the home hero turntable: from the admin (Settings → heroSpin), else the built-in demo car. */
export const getHeroSpin = cache(async (): Promise<string[]> => {
  const demo = Array.from({ length: 8 }, (_, i) => `/img/spin/${String(i + 1).padStart(2, '0')}.webp`)
  try {
    const payload = await payloadClient()
    const s = await payload.findGlobal({ slug: 'settings', depth: 1 })
    const urls = (s.heroSpin ?? [])
      .map((m) => (typeof m === 'object' && m ? (m.sizes?.hero?.url ?? m.url) : null))
      .filter((u): u is string => !!u)
    return urls.length >= 2 ? urls : demo
  } catch {
    return demo
  }
})
