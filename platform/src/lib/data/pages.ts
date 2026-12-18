import 'server-only'
import { cache } from 'react'
import type { Locale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { getHomeDict } from '@/i18n/home'
import { payloadClient } from '../payload'

const lines = (v: string | null | undefined, def: readonly string[]) => {
  const l = (v ?? '').split('\n').map((s) => s.trim()).filter(Boolean)
  return l.length ? l : [...def]
}
const or = (v: string | null | undefined, def: string) => (v && v.trim() ? v : def)

/**
 * Home page texts: what the admin filled in (Website → Home page) over the built-in texts.
 * No locale fallback: an empty Russian field shows the built-in Russian text, not the English one from the admin.
 */
export const getHomeContent = cache(async (locale: Locale) => {
  const h = getHomeDict(locale)
  const t = getDictionary(locale)
  let p: Record<string, any> = {} // eslint-disable-line @typescript-eslint/no-explicit-any -- global read below may fail on a fresh DB
  try {
    const payload = await payloadClient()
    p = (await payload.findGlobal({ slug: 'home-page', locale, fallbackLocale: false, depth: 0 })) as typeof p
  } catch {
    // table not migrated yet: built-in texts
  }
  const stats = (p.stats ?? []) as { value: string; label: string }[]
  const reviews = (p.reviews ?? []) as { text: string; name: string; date?: string; stars?: number }[]
  return {
    ...h,
    heroKicker: or(p.heroKicker, t.hero.kicker),
    heroLead: or(p.heroLead, t.hero.lead),
    title: lines(p.heroTitle, h.title),
    stats: stats.length ? stats.map((s) => ({ v: s.value, l: s.label })) : h.stats,
    statsPlaceholder: !stats.length,
    servicesKicker: or(p.servicesKicker, h.servicesKicker),
    servicesTitle: lines(p.servicesTitle, h.servicesTitle),
    howKicker: or(p.howKicker, h.howKicker),
    howTitle: lines(p.howTitle, h.howTitle),
    steps: p.steps?.length ? (p.steps as { title: string; text: string }[]).map((s) => ({ t: s.title, d: s.text })) : h.steps,
    partsKicker: or(p.partsKicker, h.partsKicker),
    partsLead: or(p.partsLead, h.partsLead),
    reviewsKicker: or(p.reviewsKicker, h.reviewsKicker),
    reviewsTitle: or(p.reviewsTitle, h.reviewsTitle),
    reviewsScore: or(p.reviewsScore, h.reviewsScore),
    reviewCards: reviews.length
      ? reviews.map((r) => ({ text: r.text, meta: [r.name, 'Google', r.date].filter(Boolean).join(' · '), stars: `${r.stars ?? 5}` }))
      : h.reviews.map((r) => ({ text: r, meta: h.reviewMeta, stars: '[X]' })),
    visitKicker: or(p.visitKicker, h.visitKicker),
    visitTitle: lines(p.visitTitle, h.visitTitle),
    serving: or(p.serving, h.serving),
    ctaTitle: lines(p.ctaTitle, h.ctaTitle),
    ctaLead: or(p.ctaLead, h.ctaLead),
  }
})
