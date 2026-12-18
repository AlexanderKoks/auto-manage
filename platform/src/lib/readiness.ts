import type { Field } from 'payload'

/** One check: label shown when missing, and whether the document passes it. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- documents of different collections
type Doc = Record<string, any>
type Check = [label: string, ok: (d: Doc) => boolean]

const has = (v: unknown) => v !== null && v !== undefined && v !== ''
const count = (v: unknown) => (Array.isArray(v) ? v.length : 0)

export const PART_CHECKS: Check[] = [
  ['4+ photos', (d) => count(d.photos) >= 4],
  ['price', (d) => has(d.price)],
  ['make, model, years', (d) => has(d.make) && has(d.model) && has(d.yearFrom)],
  ['OEM or Partslink number', (d) => has(d.oemNumber) || has(d.partslinkNumber)],
  ['condition', (d) => has(d.condition)],
  ['description', (d) => has(d.description)],
  ['shelf location', (d) => has(d.location)],
]

export const VEHICLE_CHECKS: Check[] = [
  ['VIN', (d) => String(d.vin ?? '').length === 17],
  ['10+ photos', (d) => count(d.photos) >= 10],
  ['price', (d) => has(d.price)],
  ['mileage', (d) => has(d.mileage)],
  ['description', (d) => has(d.description)],
  ['credit application link', (d) => has(d.creditAppUrl)],
]

export const SERVICE_CHECKS: Check[] = [
  ['photo', (d) => has(d.image)],
  ['"from" price or time', (d) => has(d.priceFrom) || has(d.timeText) || has(d.durationMin)],
  ['short summary', (d) => has(d.summary)],
  ["what's included", (d) => count(d.includes) > 0],
  ['signs you need it', (d) => count(d.signs) > 0],
]

export function readiness(checks: Check[], d: Doc) {
  const missing = checks.filter(([, ok]) => !ok(d)).map(([l]) => l)
  return { score: Math.round(((checks.length - missing.length) / checks.length) * 100), missing }
}

/**
 * Two computed, not stored, fields: "Ready %" (a list column) and "Missing" (the sidebar checklist).
 * They are worked out on every read, so they never go stale and need no migration.
 */
export const readinessFields = (checks: Check[]): Field[] => [
  {
    name: 'readiness',
    label: 'Ready %',
    type: 'number',
    virtual: true,
    admin: { readOnly: true, position: 'sidebar', description: 'How complete this record is. Saved records only.' },
    hooks: { afterRead: [({ data }) => readiness(checks, data ?? {}).score] },
  },
  {
    name: 'missing',
    type: 'text',
    virtual: true,
    admin: { readOnly: true, position: 'sidebar' },
    hooks: { afterRead: [({ data }) => readiness(checks, data ?? {}).missing.join(', ') || 'Nothing, all set'] },
  },
]
