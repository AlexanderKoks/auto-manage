'use server'

import { z } from 'zod'
import { isLocale, type Locale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { createBooking, createLead, getCalendars, upcomingByPhone, type Calendars } from '@/lib/data/requests'
import { listServices } from '@/lib/data/services'
import { isNoPlace } from '@/lib/booking/guard'
import { shopInstant } from '@/lib/booking/time'
import { notifyStaff } from '@/lib/notify'
import { rateLimit, verifyTurnstile } from '@/lib/security'
import { getBookDict } from '@/i18n/book'

export type FormState = { ok?: boolean; message?: string; errors?: Record<string, string>; calendars?: Calendars }

/** Visits ahead allowed under one phone number; more are booked by phone. */
const MAX_UPCOMING = 2

const phone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[^\d+]/g, ''))
  .refine((v) => v.replace(/\D/g, '').length >= 10 && v.length <= 16, 'Invalid phone')
const base = {
  name: z.string().trim().min(2).max(80),
  phone,
  email: z.union([z.literal(''), z.string().trim().email().max(120)]).optional(),
  message: z.string().trim().max(2000).optional(),
  smsConsent: z.literal('on').optional(),
  locale: z.string(),
  company: z.string().max(0).optional(), // honeypot: must stay empty
}

const bookingSchema = z.object({
  ...base,
  service: z.coerce.number().int().positive().optional().or(z.literal('').transform(() => undefined)),
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  vehicle: z.string().trim().max(80).optional(),
})

const leadSchema = z.object({
  ...base,
  part: z.coerce.number().int().positive(),
  vin: z.union([z.literal(''), z.string().trim().toUpperCase().regex(/^[A-HJ-NPR-Z0-9]{17}$/)]).optional(),
})

const fieldErrors = (e: z.ZodError) =>
  Object.fromEntries(e.issues.map((i) => [String(i.path[0]), i.message])) as Record<string, string>

async function guard(fd: FormData, key: string, locale: Locale): Promise<FormState | null> {
  const t = getDictionary(locale)
  if (!(await rateLimit(key))) return { ok: false, message: t.book.tooMany }
  if (!(await verifyTurnstile(fd.get('cf-turnstile-response') as string | null))) return { ok: false, message: t.book.error }
  return null
}

export async function submitBooking(_: FormState, fd: FormData): Promise<FormState> {
  const raw = Object.fromEntries(fd)
  const locale: Locale = isLocale(String(raw.locale)) ? (raw.locale as Locale) : 'en'
  const t = getDictionary(locale)
  const blocked = await guard(fd, 'booking', locale)
  if (blocked) return blocked
  const parsed = bookingSchema.safeParse(raw)
  if (!parsed.success) return { ok: false, message: t.book.error, errors: fieldErrors(parsed.error) }
  const d = parsed.data
  const b = getBookDict(locale)
  // The place is gone or was never offered: send fresh calendars, the form keeps everything typed
  const taken = async (): Promise<FormState> => ({ ok: false, message: b.taken, calendars: await getCalendars() })

  const service = d.service ? (await listServices(locale)).find((s) => s.id === d.service) : undefined
  if (d.service && (!service || service.bookingMode === 'off')) return { ok: false, message: t.book.error }
  const calendars = await getCalendars()
  const offered = (calendars[d.service ?? 0] ?? calendars.any).find((x) => x.day === d.day)?.times.find((x) => x.time === d.time)
  if (!offered?.free) return taken()
  if ((await upcomingByPhone(d.phone)) >= MAX_UPCOMING) return { ok: false, message: b.tooManyVisits }

  let id: number
  try {
    const doc = await createBooking({
      service: d.service,
      startsAt: shopInstant(d.day, d.time).toISOString(),
      vehicle: d.vehicle,
      name: d.name,
      phone: d.phone,
      email: d.email || undefined,
      message: d.message,
      smsConsent: d.smsConsent === 'on',
      consentText: d.smsConsent === 'on' ? b.consent : '', // the exact text shown next to the box
      locale,
    })
    id = doc.id
  } catch (e) {
    if (isNoPlace(e)) return taken() // somebody was a moment faster
    throw e
  }
  await notifyStaff('booking', `${d.name} · ${d.day} ${d.time}`, `/admin/collections/bookings/${id}`)
  return { ok: true, message: t.book.ok }
}

export async function submitLead(_: FormState, fd: FormData): Promise<FormState> {
  const raw = Object.fromEntries(fd)
  const locale: Locale = isLocale(String(raw.locale)) ? (raw.locale as Locale) : 'en'
  const t = getDictionary(locale)
  const blocked = await guard(fd, 'lead', locale)
  if (blocked) return blocked
  const parsed = leadSchema.safeParse(raw)
  if (!parsed.success) return { ok: false, message: t.book.error, errors: fieldErrors(parsed.error) }
  const d = parsed.data
  const doc = await createLead({
    type: 'part',
    part: d.part,
    name: d.name,
    phone: d.phone,
    email: d.email || undefined,
    message: [d.vin ? `VIN: ${d.vin}` : '', d.message].filter(Boolean).join('\n') || undefined,
    smsConsent: d.smsConsent === 'on',
    consentText: d.smsConsent === 'on' ? t.book.consent : '',
    locale,
  })
  await notifyStaff('lead', `${d.name} · part #${d.part}`, `/admin/collections/leads/${doc.id}`)
  return { ok: true, message: t.lead.ok }
}
