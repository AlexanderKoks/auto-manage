import { addDays, shopInstant, shopTime, weekday } from './time'

/**
 * How many cars the shop can still take. Pure functions: no database, no clock of their own.
 * The site calendar and the check on save both use them, so they cannot disagree.
 */

export type DayRule = {
  /** Drop-off times, "HH:MM", sorted. Empty = closed for bookings. */
  times: string[]
  maxCars: number
}
export type Exception = {
  from: string
  to: string
  maxCars: number
  /** Replaces the usual times when set */
  times?: string[]
}
export type Rules = {
  /** Index 0 = Sunday … 6 = Saturday */
  week: DayRule[]
  exceptions: Exception[]
  maxPerTime: number
  noticeHours: number
  daysAhead: number
}
/** A visit that takes a place. */
export type Visit = { day: string; time: string; service?: number | null }

export type OpenTime = { time: string; free: boolean }
export type CalendarDay = { day: string; status: 'open' | 'few' | 'full' | 'closed'; left: number; times: OpenTime[] }

/** Statuses that hold a place in the shop. Cancelled and No-show give it back. */
export const OCCUPYING = ['New', 'Confirmed', 'Done'] as const
export const occupies = (status: unknown) => (OCCUPYING as readonly unknown[]).includes(status ?? 'New')

const TIME = /^([01]?\d|2[0-3]):([0-5]\d)$/

/** "9:00, 10:30" → ["09:00","10:30"]. Returns null when something is not a time. */
export function parseTimes(text: string | null | undefined): string[] | null {
  const items = String(text ?? '').split(',').map((s) => s.trim()).filter(Boolean)
  if (items.some((s) => !TIME.test(s))) return null
  return [...new Set(items.map((s) => s.padStart(5, '0')))].sort()
}

export function dayRule(rules: Rules, day: string): DayRule {
  const base = rules.week[weekday(day)]
  // Several exceptions on one date: the strictest one wins
  const ex = rules.exceptions.filter((e) => e.from <= day && day <= e.to).sort((a, b) => a.maxCars - b.maxCars)[0]
  if (!ex) return base
  return { times: ex.times?.length ? ex.times : base.times, maxCars: ex.maxCars }
}

const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3))

/**
 * The drop-off time a visit falls into. A phone booking at 10:20 uses up the 10:00 place;
 * the last time of the day lasts one hour, so an evening walk-in blocks nothing.
 */
export function slotOf(times: string[], time: string): string | null {
  let slot: string | null = null
  for (const t of times) if (t <= time) slot = t
  return slot === times.at(-1) && slot && minutes(time) - minutes(slot) >= 60 ? null : slot
}

export type Refusal = 'closed' | 'day-full' | 'time-full' | 'service-full'

/** Limits only. Staff bookings use this directly, so any time of an open day is fine for them. */
export function checkLimits(rules: Rules, visits: Visit[], want: Visit, serviceMax?: number | null): Refusal | null {
  const rule = dayRule(rules, want.day)
  if (!rule.maxCars || !rule.times.length) return 'closed'
  const same = visits.filter((v) => v.day === want.day)
  if (same.length >= rule.maxCars) return 'day-full'
  if (serviceMax != null && want.service != null && same.filter((v) => v.service === want.service).length >= serviceMax) return 'service-full'
  const slot = slotOf(rule.times, want.time)
  if (slot && same.filter((v) => slotOf(rule.times, v.time) === slot).length >= rules.maxPerTime) return 'time-full'
  return null
}

/** Every day a customer can see, today included. */
export function calendar(rules: Rules, visits: Visit[], now: Date, service?: { id: number; maxPerDay?: number | null }): CalendarDay[] {
  const today = shopTime(now).day
  const earliest = now.getTime() + rules.noticeHours * 3_600_000
  return Array.from({ length: rules.daysAhead + 1 }, (_, i) => {
    const day = addDays(today, i)
    const rule = dayRule(rules, day)
    const upcoming = rule.maxCars ? rule.times.filter((t) => shopInstant(day, t).getTime() >= earliest) : []
    if (!upcoming.length) return { day, status: 'closed', left: 0, times: [] }
    const times = upcoming.map((time) => ({
      time,
      free: checkLimits(rules, visits, { day, time, service: service?.id }, service?.maxPerDay) === null,
    }))
    const same = visits.filter((v) => v.day === day)
    const ofService = service?.maxPerDay != null ? service.maxPerDay - same.filter((v) => v.service === service.id).length : Infinity
    const freeTimes = times.filter((t) => t.free).length
    const left = Math.max(0, Math.min(rule.maxCars - same.length, ofService, freeTimes * rules.maxPerTime))
    return { day, status: !left ? 'full' : left === 1 ? 'few' : 'open', left, times }
  })
}
