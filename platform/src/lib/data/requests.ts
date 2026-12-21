import 'server-only'
import { payloadClient } from '../payload'
import { calendar, OCCUPYING, type CalendarDay } from '../booking/availability'
import { loadRules, loadVisits } from '../booking/rules'
import { addDays, shopTime } from '../booking/time'
import type { Locale } from '@/i18n/config'

type Consent = { smsConsent: boolean; consentText: string; locale: Locale; utm?: Record<string, string> }

/** Writes go through these functions only (server actions call them after validation). */
export async function createBooking(data: {
  service?: number
  startsAt: string
  vehicle?: string
  name: string
  phone: string
  email?: string
  message?: string
} & Consent) {
  const payload = await payloadClient()
  return payload.create({
    collection: 'bookings',
    overrideAccess: true,
    data: { ...data, source: 'Website', status: 'New', consentAt: data.smsConsent ? new Date().toISOString() : undefined },
  })
}

/** Free days for the site: 'any' for the shop as a whole, plus a calendar for each service with its own limit. */
export type Calendars = { any: CalendarDay[] } & Record<number, CalendarDay[]>

export async function getCalendars(): Promise<Calendars> {
  const payload = await payloadClient()
  const now = new Date()
  const today = shopTime(now).day
  const rules = await loadRules({ payload })
  const [visits, limited] = await Promise.all([
    loadVisits({ payload }, today, addDays(today, rules.daysAhead)),
    payload.find({ collection: 'services', where: { maxPerDay: { exists: true } }, select: { maxPerDay: true }, depth: 0, pagination: false }),
  ])
  const out: Calendars = { any: calendar(rules, visits, now) }
  for (const s of limited.docs) if (s.maxPerDay != null) out[s.id] = calendar(rules, visits, now, { id: s.id, maxPerDay: s.maxPerDay })
  return out
}

/** Visits still ahead under this phone number. Stops one person, or a simple bot, from filling the calendar. */
export async function upcomingByPhone(phone: string): Promise<number> {
  const payload = await payloadClient()
  const { totalDocs } = await payload.count({
    collection: 'bookings',
    where: { and: [{ phone: { like: phone.replace(/\D/g, '').slice(-10) } }, { status: { in: [...OCCUPYING] } }, { startsAt: { greater_than: new Date().toISOString() } }, { source: { equals: 'Website' } }] },
    overrideAccess: true,
  })
  return totalDocs
}

export async function createLead(data: {
  type: 'part' | 'vehicle' | 'service' | 'trade-in' | 'general'
  part?: number
  name: string
  phone: string
  email?: string
  message?: string
} & Consent) {
  const payload = await payloadClient()
  return payload.create({
    collection: 'leads',
    overrideAccess: true,
    data: { ...data, consentAt: data.smsConsent ? new Date().toISOString() : undefined },
  })
}
