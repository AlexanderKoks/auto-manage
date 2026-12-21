import { sql } from '@payloadcms/db-postgres'
import { ValidationError, type CollectionBeforeChangeHook, type PayloadRequest } from 'payload'
import { checkLimits, occupies, type Refusal } from './availability'
import { loadRules, loadVisits } from './rules'
import { shopTime } from './time'

const MESSAGES: Record<Refusal, string> = {
  closed: 'The shop takes no cars on this day.',
  'day-full': 'All places on this day are taken.',
  'time-full': 'This drop-off time is taken.',
  'service-full': 'This service is fully booked on this day.',
}

/** The place was taken or closed. The site catches it and offers another time. */
export class NoPlaceError extends ValidationError {
  readonly noPlace = true
  constructor(reason: Refusal, req: PayloadRequest) {
    const message = `${MESSAGES[reason]} Pick another time, or tick "Allow over the limit".`
    super({ collection: 'bookings', req, errors: [{ path: 'startsAt', message }] })
    // Pages and the API are separate bundles that share one Payload instance. When the other bundle
    // reports this error, the field details are lost and only the message reaches the admin.
    this.message = message
  }
}

/** For the same reason `instanceof` can fail between bundles, so the error carries its own mark. */
export const isNoPlace = (e: unknown) => e instanceof Error && 'noPlace' in e

type Session = { db: { execute: (q: unknown) => Promise<unknown> } }

/**
 * Makes simultaneous bookings for one day wait for each other until the first one is saved.
 * The lock ends with the transaction, so it also works behind a transaction pooler (Supabase).
 */
async function lockDay(req: PayloadRequest, day: string) {
  const id = await req.transactionID
  const session = id ? (req.payload.db as unknown as { sessions?: Record<string, Session> }).sessions?.[id] : undefined
  // Without a transaction the lock would end at once and two customers could get one place.
  if (!session) throw new Error('Bookings must be saved inside a database transaction')
  await session.db.execute(sql`select pg_advisory_xact_lock(hashtext(${`booking:${day}`}))`)
}

/**
 * Runs on every save of a booking: site, admin and API. A visit that starts to hold a place,
 * or moves to another time, must fit the limits.
 */
export const guardPlace: CollectionBeforeChangeHook = async ({ data, originalDoc, operation, req }) => {
  const next = { ...originalDoc, ...data }
  if (!next.startsAt || !occupies(next.status) || next.overLimit) return data
  const moved = operation === 'create' || new Date(next.startsAt).getTime() !== new Date(originalDoc?.startsAt ?? 0).getTime()
  if (!moved && occupies(originalDoc?.status)) return data

  const at = shopTime(new Date(next.startsAt))
  await lockDay(req, at.day)
  const ctx = { payload: req.payload, req }
  const rules = await loadRules(ctx)
  const visits = await loadVisits(ctx, at.day, at.day, originalDoc?.id)
  const service = next.service && typeof next.service === 'object' ? next.service.id : next.service
  const max = service
    ? (await req.payload.findByID({ collection: 'services', id: service, depth: 0, req, overrideAccess: true, disableErrors: true }))?.maxPerDay
    : null
  const refusal = checkLimits(rules, visits, { ...at, service }, max)
  if (refusal) throw new NoPlaceError(refusal, req)
  return data
}
