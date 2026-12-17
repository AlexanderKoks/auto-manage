import 'server-only'
import { cache } from 'react'
import type { Locale } from '@/i18n/config'
import { payloadClient } from '../payload'

export const getSettings = cache(async (locale: Locale) => {
  const payload = await payloadClient()
  return payload.findGlobal({ slug: 'settings', locale, depth: 1 }) // depth 1: shopPhoto and heroCar.image as media docs
})

/** Wheel centres are the hub centres (rotation axis), in % of the image; rimD is the spinning disc, % of width. */
export type HeroCar = { src: string; ratio: number; rearX: number; rearY: number; frontX: number; frontY: number; rimD: number; rearRim?: string; frontRim?: string }

// Hub centres measured on the photo (2026-12-16); the discs are pre-cut around them so the spin is true.
const DEMO_CAR: HeroCar = {
  src: '/img/hero-side.webp',
  ratio: 1600 / 475,
  rearX: 21.5,
  rearY: 76.737,
  frontX: 84.656,
  frontY: 76.863,
  rimD: 10,
  rearRim: '/img/hero-rim-rear.webp',
  frontRim: '/img/hero-rim-front.webp',
}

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
