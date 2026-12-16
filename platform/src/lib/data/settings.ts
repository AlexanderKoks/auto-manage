import 'server-only'
import { cache } from 'react'
import type { Locale } from '@/i18n/config'
import { payloadClient } from '../payload'

export const getSettings = cache(async (locale: Locale) => {
  const payload = await payloadClient()
  return payload.findGlobal({ slug: 'settings', locale, depth: 0 })
})

export type HeroCar = { src: string; ratio: number; rearX: number; rearY: number; frontX: number; frontY: number; rimD: number }

const DEMO_CAR: HeroCar = { src: '/img/hero-side.webp', ratio: 1600 / 475, rearX: 21.18, rearY: 77.49, frontX: 84.59, frontY: 76.51, rimD: 11.24 }

/** Hero car from the admin (Settings → heroCar), else the built-in demo Mercedes. */
export const getHeroCar = cache(async (): Promise<HeroCar> => {
  try {
    const payload = await payloadClient()
    const s = await payload.findGlobal({ slug: 'settings', depth: 1 })
    const c = s.heroCar
    const m = c?.image
    if (!c || !m || typeof m !== 'object' || !m.url || !m.width || !m.height) return DEMO_CAR
    return {
      src: m.url,
      ratio: m.width / m.height,
      rearX: c.rearX ?? DEMO_CAR.rearX,
      rearY: c.rearY ?? DEMO_CAR.rearY,
      frontX: c.frontX ?? DEMO_CAR.frontX,
      frontY: c.frontY ?? DEMO_CAR.frontY,
      rimD: c.rimD ?? DEMO_CAR.rimD,
    }
  } catch {
    return DEMO_CAR
  }
})
