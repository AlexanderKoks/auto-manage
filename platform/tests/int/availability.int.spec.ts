import { describe, expect, it } from 'vitest'
import { calendar, checkLimits, parseTimes, slotOf, type Rules, type Visit } from '@/lib/booking/availability'
import { addDays, shopInstant, shopTime } from '@/lib/booking/time'

const work = { times: ['09:00', '10:00', '11:00'], maxCars: 2 }
const rules: Rules = {
  week: [{ times: [], maxCars: 0 }, work, work, work, work, work, { times: ['10:00'], maxCars: 1 }],
  exceptions: [],
  maxPerTime: 1,
  noticeHours: 3,
  daysAhead: 30,
}
const MON = '2027-01-04'
const v = (time: string, day = MON, service?: number): Visit => ({ day, time, service })

describe('shop time', () => {
  it('is right in winter, in summer and around both clock changes', () => {
    expect(shopInstant('2027-01-04', '09:00').toISOString()).toBe('2027-01-04T15:00:00.000Z')
    expect(shopInstant('2027-07-05', '09:00').toISOString()).toBe('2027-07-05T14:00:00.000Z')
    for (const day of ['2027-03-13', '2027-03-14', '2027-03-15', '2027-11-06', '2027-11-07', '2027-11-08'])
      for (const time of ['00:00', '09:00', '23:30']) expect(shopTime(shopInstant(day, time))).toEqual({ day, time })
  })
  it('keeps late evening on the same shop day', () => {
    expect(shopTime(new Date('2027-01-05T03:00:00Z'))).toEqual({ day: MON, time: '21:00' })
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01')
  })
})

describe('limits', () => {
  it('reads times typed by staff', () => {
    expect(parseTimes('10:00, 9:00,9:00')).toEqual(['09:00', '10:00'])
    expect(parseTimes('')).toEqual([])
    expect(parseTimes('9am')).toBeNull()
  })
  it('puts a phone booking between two times into the earlier one', () => {
    expect(slotOf(work.times, '10:20')).toBe('10:00')
    expect(slotOf(work.times, '08:00')).toBeNull()
    expect(slotOf(work.times, '11:59')).toBe('11:00')
    expect(slotOf(work.times, '12:00')).toBeNull()
  })
  it('refuses a full time, a full day, a closed day and a full service', () => {
    expect(checkLimits(rules, [v('09:00')], v('09:00'))).toBe('time-full')
    expect(checkLimits(rules, [v('09:00')], v('10:00'))).toBeNull()
    expect(checkLimits(rules, [v('09:00'), v('10:00')], v('11:00'))).toBe('day-full')
    expect(checkLimits(rules, [], v('10:00', '2027-01-03'))).toBe('closed')
    expect(checkLimits(rules, [v('09:00', MON, 5)], v('10:00', MON, 5), 1)).toBe('service-full')
    expect(checkLimits(rules, [v('09:00', MON, 5)], v('10:00', MON, 6), 1)).toBeNull()
  })
  it('applies exceptions to every date of the range, the strictest first', () => {
    const r = { ...rules, exceptions: [{ from: MON, to: '2027-01-06', maxCars: 1 }, { from: '2027-01-06', to: '2027-01-06', maxCars: 0 }] }
    expect(checkLimits(r, [v('09:00')], v('10:00'))).toBe('day-full')
    expect(checkLimits(r, [], v('10:00', '2027-01-06'))).toBe('closed')
    expect(checkLimits(r, [], v('10:00', '2027-01-07'))).toBeNull()
  })
})

describe('calendar', () => {
  const now = shopInstant(MON, '07:30')
  it('shows free, last, full and closed days, and respects the notice', () => {
    const c = calendar(rules, [v('09:00', '2027-01-05'), v('09:00', '2027-01-06'), v('10:00', '2027-01-06')], now)
    const day = (d: string) => c.find((x) => x.day === d)!
    expect(c).toHaveLength(31)
    expect(day(MON).times.map((t) => t.time)).toEqual(['11:00']) // 09:00 and 10:00 are inside the 3 hours
    expect(day('2027-01-05')).toMatchObject({ status: 'few', left: 1 })
    expect(day('2027-01-06')).toMatchObject({ status: 'full', left: 0 })
    expect(day('2027-01-07')).toMatchObject({ status: 'open', left: 2 })
    expect(day('2027-01-10').status).toBe('closed')
  })
  it('marks today closed when no time is left', () => {
    expect(calendar(rules, [], shopInstant(MON, '18:00'))[0].status).toBe('closed')
  })
})
