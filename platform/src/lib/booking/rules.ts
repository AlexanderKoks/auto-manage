import type { Payload, PayloadRequest } from 'payload'
import { OCCUPYING, parseTimes, type Rules, type Visit } from './availability'
import { addDays, shopInstant, shopTime } from './time'

/** Order matches Date.getUTCDay(): 0 = Sunday */
export const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const

type Ctx = { payload: Payload; req?: PayloadRequest }

/** Reads the shop's rules from the admin: Company settings → Booking, and Closed days & limits. */
export async function loadRules({ payload, req }: Ctx): Promise<Rules> {
  // One after another: inside a save these share a single database transaction.
  const s = await payload.findGlobal({ slug: 'settings', depth: 0, req, overrideAccess: true })
  const today = shopTime(new Date()).day
  const ex = await payload.find({
    collection: 'booking-exceptions',
    where: { or: [{ to: { greater_than_equal: today } }, { from: { greater_than_equal: today } }] },
    depth: 0,
    pagination: false,
    req,
    overrideAccess: true,
  })
  return {
    week: WEEKDAYS.map((d) => ({ times: parseTimes(s.bookingWeek?.[d]?.times) ?? [], maxCars: s.bookingWeek?.[d]?.maxCars ?? 0 })),
    // The admin day picker stores noon UTC, so the first 10 characters are the chosen day
    exceptions: ex.docs.map((e) => ({
      from: e.from.slice(0, 10),
      to: (e.to ?? e.from).slice(0, 10),
      maxCars: e.maxCars ?? 0,
      times: parseTimes(e.times) ?? undefined,
    })),
    maxPerTime: s.bookingMaxPerTime ?? 1,
    noticeHours: s.bookingNoticeHours ?? 3,
    daysAhead: s.bookingDaysAhead ?? 30,
  }
}

/** Visits that hold a place between two shop days, both included. */
export async function loadVisits({ payload, req }: Ctx, from: string, to: string, exceptId?: number): Promise<Visit[]> {
  const res = await payload.find({
    collection: 'bookings',
    where: {
      and: [
        { status: { in: [...OCCUPYING] } },
        { startsAt: { greater_than_equal: shopInstant(from, '00:00').toISOString() } },
        { startsAt: { less_than: shopInstant(addDays(to, 1), '00:00').toISOString() } },
        ...(exceptId ? [{ id: { not_equals: exceptId } }] : []),
      ],
    },
    select: { startsAt: true, service: true },
    depth: 0,
    pagination: false,
    req,
    overrideAccess: true,
  })
  return res.docs.flatMap((b) => (b.startsAt ? [{ ...shopTime(new Date(b.startsAt)), service: b.service as number | null }] : []))
}
