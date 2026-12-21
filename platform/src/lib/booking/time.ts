/**
 * Shop time. Visits are stored in UTC; every rule (days, drop-off times) is in Dallas time.
 * A "day key" is the shop's calendar day, "YYYY-MM-DD".
 */
export const SHOP_TZ = 'America/Chicago'

const parts = new Intl.DateTimeFormat('en-CA', {
  timeZone: SHOP_TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/** The shop's calendar day and clock time of an instant. */
export function shopTime(at: Date): { day: string; time: string } {
  const p = Object.fromEntries(parts.formatToParts(at).map((x) => [x.type, x.value]))
  return { day: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` }
}

/** The instant of a shop day + time. Correct on both sides of a daylight saving change. */
export function shopInstant(day: string, time: string): Date {
  const target = Date.parse(`${day}T${time}:00Z`)
  let guess = target
  // The first pass may use the offset from the other side of a DST change; the second settles it.
  for (let i = 0; i < 2; i++) {
    const s = shopTime(new Date(guess))
    guess += target - Date.parse(`${s.day}T${s.time}:00Z`)
  }
  return new Date(guess)
}

export const isDay = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00Z`))

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** 0 = Sunday … 6 = Saturday */
export const weekday = (day: string) => new Date(`${day}T12:00:00Z`).getUTCDay()

/** Formats a day key without shifting it to the viewer's time zone. */
export const formatDay = (day: string, tag: string, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(tag, { ...opts, timeZone: 'UTC' }).format(new Date(`${day}T12:00:00Z`)).replace(/\./g, '')
