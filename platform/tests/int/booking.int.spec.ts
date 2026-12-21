import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { NoPlaceError } from '@/lib/booking/guard'
import { addDays, shopInstant, shopTime, weekday } from '@/lib/booking/time'

let payload: Payload
const TAG = 'vitest-booking'
// A Tuesday far enough ahead not to meet real rows
let day = addDays(shopTime(new Date()).day, 200)
while (weekday(day) !== 2) day = addDays(day, 1)

const book = (time: string, extra: object = {}, on = day) =>
  payload.create({ collection: 'bookings', data: { name: TAG, phone: '2145550100', source: 'Website', startsAt: shopInstant(on, time).toISOString(), ...extra } })
const clean = async () => {
  await payload.delete({ collection: 'bookings', where: { name: { equals: TAG } } })
  await payload.delete({ collection: 'booking-exceptions', where: { note: { equals: TAG } } })
}

describe('booking places in the database', () => {
  let before: Awaited<ReturnType<typeof payload.findGlobal<'settings', object>>>
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    before = await payload.findGlobal({ slug: 'settings', depth: 0 })
    await payload.updateGlobal({ slug: 'settings', data: { bookingMaxPerTime: 1, bookingWeek: { ...before.bookingWeek, tue: { times: '09:00,10:00,11:00,12:00,13:00,14:00', maxCars: 4 } } } })
    await clean()
  })
  afterAll(async () => {
    await clean()
    await payload.updateGlobal({ slug: 'settings', data: { bookingMaxPerTime: before.bookingMaxPerTime, bookingWeek: before.bookingWeek } })
  })

  it('30 customers at once: one gets the time, four get the day', async () => {
    const same = await Promise.allSettled(Array.from({ length: 30 }, () => book('09:00')))
    expect(same.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    const next = addDays(day, 7)
    const times = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00']
    const spread = await Promise.allSettled(Array.from({ length: 30 }, (_, i) => book(times[i % 6], {}, next)))
    expect(spread.filter((r) => r.status === 'fulfilled')).toHaveLength(4)
    for (const r of [...same, ...spread]) if (r.status === 'rejected') expect(r.reason).toBeInstanceOf(NoPlaceError)
  })

  it('a cancelled visit gives the place back and cannot return once it is taken', async () => {
    const first = (await payload.find({ collection: 'bookings', where: { name: { equals: TAG } }, sort: 'startsAt', limit: 1 })).docs[0]
    await payload.update({ collection: 'bookings', id: first.id, data: { status: 'Cancelled' } })
    await book('09:00')
    await expect(payload.update({ collection: 'bookings', id: first.id, data: { status: 'New' } })).rejects.toThrow(NoPlaceError)
  })

  it('editing a visit without moving it is always allowed, moving it to a taken time is not', async () => {
    const b = await book('10:00')
    await payload.update({ collection: 'bookings', id: b.id, data: { status: 'Confirmed', message: 'call first' } })
    await expect(payload.update({ collection: 'bookings', id: b.id, data: { startsAt: shopInstant(day, '09:00').toISOString() } })).rejects.toThrow(NoPlaceError)
  })

  it('a closed day takes nobody, except when staff allow it', async () => {
    const off = addDays(day, 14)
    await payload.create({ collection: 'booking-exceptions', data: { from: `${off}T12:00:00.000Z`, maxCars: 0, note: TAG } })
    await expect(book('09:00', {}, off)).rejects.toThrow(NoPlaceError)
    await expect(book('09:00', { overLimit: true }, off)).resolves.toBeTruthy()
  })

  it('visitors cannot create or read bookings and closed days through the API', async () => {
    const data = { name: TAG, phone: '2145550100', startsAt: shopInstant(day, '13:00').toISOString() }
    await expect(payload.create({ collection: 'bookings', data, overrideAccess: false })).rejects.toThrow()
    await expect(payload.find({ collection: 'booking-exceptions', overrideAccess: false })).rejects.toThrow()
  })
})
