import 'server-only'
import { cache } from 'react'
import type { Locale } from '@/i18n/config'
import { payloadClient } from '../payload'
import { DEMO_PHONE, getHomeDict } from '@/i18n/home'

export const getSettings = cache(async (locale: Locale) => {
  const payload = await payloadClient()
  return payload.findGlobal({ slug: 'settings', locale, depth: 1 }) // depth 1: shopPhoto and heroCar.image as media docs
})

const CLOSED: Record<Locale, string> = { en: 'Closed', es: 'Cerrado', ru: 'Выходной' }

/** "13:30" -> "1:30 pm" in English; other languages keep 24-hour time. */
const clock = (v: string | null | undefined, locale: Locale) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(v ?? '').trim())
  if (!m) return String(v ?? '')
  if (locale !== 'en') return `${Number(m[1])}:${m[2]}`
  const h = Number(m[1])
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? 'am' : 'pm'}`
}

/**
 * Public phone and hours, one source for the whole site.
 * Until the owner ticks Company settings → "Show real contacts", the site shows placeholders and no tel: link.
 */
export const getContacts = cache(async (locale: Locale) => {
  const s = await getSettings(locale)
  const live = Boolean(s.contactsConfirmed)
  const phone = live && s.phone ? s.phone : DEMO_PHONE
  const digits = phone.replace(/\D/g, '')
  const hours =
    live && s.hours?.length
      ? s.hours.map((x) => ({ d: x.days, h: x.closed ? CLOSED[locale] : `${clock(x.open, locale)} – ${clock(x.close, locale)}` }))
      : getHomeDict(locale).hours
  return { live, phone, tel: live && digits.length >= 10 ? `tel:+1${digits.slice(-10)}` : null, hours }
})

export type Contacts = Awaited<ReturnType<typeof getContacts>>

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
