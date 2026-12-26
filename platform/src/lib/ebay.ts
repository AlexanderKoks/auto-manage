/**
 * eBay Seller Hub bulk upload: a CSV of scheduled listings built from parts in the site database.
 * Works without an eBay developer account: staff download the file in /admin and upload it in
 * Seller Hub → Reports → Uploads. The listings wait in Scheduled and go live by themselves at the start time.
 *
 * Pure functions only (no Payload, no env), so they are unit-tested in tests/int/ebay.int.spec.ts.
 */

import { stripLinks } from './strip-links'

/** Leaf categories from eBay's official list (CategoryIDs-Motors.csv, checked 2026-12-22). */
export const EBAY_CATEGORIES = {
  headlights: { id: 33710, path: 'Lighting & Lamps > Headlights' },
  tailLights: { id: 33716, path: 'Lighting & Lamps > Tail Lights' },
  turnSignals: { id: 33717, path: 'Lighting & Lamps > Turn Signals' },
  fenders: { id: 33644, path: 'Exterior > Fenders' },
  grilles: { id: 33645, path: 'Exterior > Grilles' },
  hoods: { id: 33646, path: 'Exterior > Hoods' },
  exteriorMirrors: { id: 33649, path: 'Exterior > Mirrors' },
  mouldings: { id: 33654, path: 'Exterior > Mouldings & Trim' },
  bumpers: { id: 33640, path: 'Exterior > Bumpers & Parts' },
  doorPanels: { id: 179850, path: 'Exterior > Exterior Door Panels & Frames' },
  doorHandles: { id: 179851, path: 'Exterior > Exterior Door Handles' },
  throttleBody: { id: 33558, path: 'Air Intake & Fuel Delivery > Throttle Body' },
  intakeManifold: { id: 36474, path: 'Air Intake & Fuel Delivery > Intake Manifold' },
  turbo: { id: 33742, path: 'Turbos, Nitrous, Superchargers > Turbo Chargers & Parts' },
  valveCovers: { id: 33627, path: 'Engines & Components > Valve Covers' },
  radiators: { id: 33602, path: 'Cooling Systems > Radiators & Parts' },
  engineComputers: { id: 33596, path: 'Computer, Chip, Cruise Control > Engine Computers' },
  instrumentClusters: { id: 33675, path: 'Gauges > Instrument Clusters' },
  seats: { id: 33701, path: 'Interior > Seats' },
  steeringWheels: { id: 33704, path: 'Interior > Steering Wheels & Horns' },
  interiorDoorPanels: { id: 33696, path: 'Interior > Interior Door Panels & Parts' },
  exhaustManifolds: { id: 33632, path: 'Exhaust > Exhaust Manifolds & Headers' },
  cylinderHeads: { id: 33617, path: 'Engines & Components > Cylinder Heads & Parts' },
  ignitionCoils: { id: 46101, path: 'Ignition Systems > Coils, Modules & Pick-Ups' },
  airCleaners: { id: 43946, path: 'Air Intake & Fuel Delivery > Air Cleaner Assemblies' },
} as const

// Order matters: the first match wins ("hood scoop grille" is a grille, "fog light cover" is not a headlight).
const CATEGORY_RULES: [RegExp, keyof typeof EBAY_CATEGORIES][] = [
  [/turn signal|side marker|blinker/i, 'turnSignals'],
  [/tail ?light|tail ?lamp|rear lamp/i, 'tailLights'],
  [/head ?light|head ?lamp/i, 'headlights'],
  [/grille/i, 'grilles'],
  [/fender/i, 'fenders'],
  [/\bhood\b/i, 'hoods'],
  [/mirror/i, 'exteriorMirrors'],
  [/bumper/i, 'bumpers'],
  [/moul?ding|trim|garnish/i, 'mouldings'],
  [/door handle/i, 'doorHandles'],
  [/interior door|door trim panel|door card/i, 'interiorDoorPanels'],
  [/\bdoor\b/i, 'doorPanels'],
  [/intake manifold/i, 'intakeManifold'], // before throttle body: "Intake Manifold with Throttle Body"
  [/throttle body/i, 'throttleBody'],
  [/exhaust manifold|header/i, 'exhaustManifolds'],
  [/air (filter|cleaner) (housing|box|assembly)|air ?box/i, 'airCleaners'],
  [/cylinder head/i, 'cylinderHeads'],
  [/ignition coil|coil pack/i, 'ignitionCoils'],
  [/turbo/i, 'turbo'],
  [/valve cover/i, 'valveCovers'],
  [/radiator/i, 'radiators'],
  [/\becu\b|\becm\b|engine (control|computer)/i, 'engineComputers'],
  [/instrument cluster|speedometer/i, 'instrumentClusters'],
  [/steering wheel/i, 'steeringWheels'],
  [/\bseat\b/i, 'seats'],
]

/** eBay category id guessed from the part name, or null when no rule matches (staff then set it by hand). */
export const guessEbayCategory = (partName: unknown): number | null => {
  const name = String(partName ?? '')
  const hit = CATEGORY_RULES.find(([re]) => re.test(name))
  return hit ? EBAY_CATEGORIES[hit[1]].id : null
}

/** eBay condition ids accepted in Car & Truck Parts. */
export const EBAY_CONDITION_IDS: Record<string, number> = {
  New: 1000,
  Remanufactured: 2500, // "Seller refurbished"
  Used: 3000,
  'For parts': 7000, // "For parts or not working"
}

/**
 * Names of the business policies in the eBay account (Seller Hub → Business policies). eBay matches them by name:
 * renaming a policy there means changing it here.
 */
export const EBAY_POLICIES = {
  shipping: {
    standard: 'Ship - Standard parcel',
    oversize: 'Ship - Oversize UPS or pickup',
    pickup: 'Ship - Local pickup only',
  },
  returns: 'Returns - 30 days buyer pays',
  // eBay does not allow "immediate payment" on pickup-only listings (error 21919177), so they have their own policy.
  payment: { standard: 'Payment - Immediate', pickup: 'Payment - Pickup' },
} as const
export type EbayShipping = keyof typeof EBAY_POLICIES.shipping

/** Header of a file eBay accepted on 2026-12-24 (20 of 20 parts). Categories need the eBayMotors site, not US. */
export const LISTING_COLUMNS = [
  'Action(SiteID=eBayMotors|Country=US|Currency=USD|Version=1193|CC=UTF-8)',
  'Custom label (SKU)',
  'Category ID',
  'Title',
  'Start price',
  'Quantity',
  'Item photo URL',
  'Condition ID',
  'Description',
  'Format',
  'Duration',
  'Schedule Time',
  'PostalCode',
  'Shipping profile name',
  'Return profile name',
  'Payment profile name',
  'WeightMajor',
  'WeightMinor',
  'WeightUnit',
  'PackageLength',
  'PackageWidth',
  'PackageDepth',
  'C:Brand',
  'C:Manufacturer Part Number',
  'C:OE/OEM Part Number',
  'C:Interchange Part Number',
  'C:Placement on Vehicle',
] as const

const MAX_PHOTOS = 24 // eBay limit per listing
const MAX_PHOTO_FIELD = 2048 // eBay limit for the photo URL field

export type EbayPart = {
  id: number | string
  sku: string
  title?: string | null
  partName?: string | null
  ebayCategoryId?: number | null
  condition?: string | null
  price?: number | null
  quantity?: number | null
  description?: string | null
  make?: string | null
  model?: string | null
  oemNumber?: string | null
  partslinkNumber?: string | null
  /** Aftermarket brand; empty for OEM parts. */
  manufacturer?: string | null
  position?: string | null
  yearFrom?: number | null
  yearTo?: number | null
  fitments?: { make: string; model: string; yearFrom?: number | null; yearTo?: number | null; notes?: string | null }[] | null
  /** Empty = worked out from the packed size. */
  ebayShipping?: EbayShipping | null
  /** Packed for shipping: pounds and inches. */
  packageWeight?: number | null
  packageLength?: number | null
  packageWidth?: number | null
  packageHeight?: number | null
  /** Ids of the photos, in order. */
  photoIds: (number | string)[]
}

export type SkippedPart = { sku: string; reasons: string[] }

const years = (from?: number | null, to?: number | null) => (from ? (to && to !== from ? `${from}-${to}` : `${from}`) : '')

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Plain description plus an "Also fits" list; eBay renders the description as HTML. */
export const buildEbayDescription = (p: EbayPart) => {
  const parts = [`<p>${escapeHtml(stripLinks(p.description || '') || p.title || '')}</p>`]
  const fits = (p.fitments ?? [])
    .map((f) => ({ ...f, notes: stripLinks(f.notes ?? '') }))
    .map((f) => [years(f.yearFrom, f.yearTo), f.make, f.model, f.notes && `(${f.notes})`].filter(Boolean).join(' '))
    .filter(Boolean)
  if (fits.length) parts.push(`<p>Also fits:</p><ul>${fits.map((f) => `<li>${escapeHtml(f)}</li>`).join('')}</ul>`)
  return parts.join('')
}

/** eBay's values for "Placement on Vehicle"; several are joined with "|". */
const PLACEMENTS = ['Front', 'Rear', 'Left', 'Right', 'Upper', 'Lower', 'Inner', 'Outer', 'Center'] as const

/** "Front Left", "front-left", "Rear, RH" → "Front|Left". Unknown words are dropped. */
export const ebayPlacement = (position: unknown) => {
  const words = String(position ?? '')
    .toLowerCase()
    .replace(/\blh\b|driver/g, 'left')
    .replace(/\brh\b|passenger/g, 'right')
    .split(/[^a-z]+/)
  return PLACEMENTS.filter((p) => words.includes(p.toLowerCase())).join('|')
}

/** Item specifics columns, in LISTING_COLUMNS order. Brand: the aftermarket maker, else the car make (OEM part). */
export const ebayItemSpecifics = (p: EbayPart) => {
  const oem = p.oemNumber?.trim() || ''
  const partslink = p.partslinkNumber?.trim() || ''
  return [p.manufacturer?.trim() || p.make?.trim() || '', oem || partslink, oem, partslink, ebayPlacement(p.position)]
}

/** RFC 4180 field: quote when needed, double the quotes. */
const csvField = (v: unknown) => {
  const s = v === null || v === undefined ? '' : String(v)
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** Weight, length, width, height; null when one of them is missing or zero. */
const packageOf = (p: EbayPart) => {
  const v = [p.packageWeight, p.packageLength, p.packageWidth, p.packageHeight]
  return v.every((n): n is number => typeof n === 'number' && n > 0) ? v : null
}

/**
 * USPS takes parcels up to 70 lb and 130 in (length + girth). eBay also applies the 70 lb limit to the
 * dimensional weight (volume / 166): a 25 lb headlight in a 37 x 27 x 14 box was refused.
 */
export const fitsStandardParcel = (weight: number, ...size: number[]) => {
  const [l, w, h] = [...size].sort((a, b) => b - a)
  return weight <= 70 && (l * w * h) / 166 <= 70 && l + 2 * (w + h) <= 130
}

/** The shipping policy set on the part, otherwise standard or oversize by the packed size. */
export const ebayShippingFor = (p: EbayPart): EbayShipping | null => {
  if (p.ebayShipping) return p.ebayShipping
  const pack = packageOf(p)
  if (!pack) return null
  const [weight, ...size] = pack
  return fitsStandardParcel(weight, ...size) ? 'standard' : 'oversize'
}

export function checkEbayPart(p: EbayPart): string[] {
  const reasons: string[] = []
  if (!(p.ebayCategoryId ?? guessEbayCategory(p.partName))) reasons.push('no eBay category (set it on the part)')
  if (!p.photoIds.length) reasons.push('no photos')
  if (p.price == null) reasons.push('no price')
  if (p.quantity === 0) reasons.push('quantity is 0')
  if (!p.title) reasons.push('no title')
  if (p.ebayShipping !== 'pickup') {
    const pack = packageOf(p)
    if (!pack) reasons.push('no packed weight and size')
    else if (p.ebayShipping === 'standard' && !fitsStandardParcel(pack[0], ...pack.slice(1)))
      reasons.push('too big or heavy for the standard parcel policy')
    // eBay rule for this category: a shipped new part over $10 must have free returns, our policy is "buyer pays".
    if (p.condition === 'New' && (p.price ?? 0) > 10) reasons.push('new part: eBay wants free returns, or set eBay shipping to pickup only')
  }
  return reasons
}

const SCHEDULE_MIN_MS = 60 * 60 * 1000 // time to download, upload and let eBay process the file
const SCHEDULE_MAX_MS = 21 * 24 * 60 * 60 * 1000 // eBay: up to 3 weeks ahead

/** Why a start time cannot be used, or null when it is fine. */
export const checkStart = (start: Date, now = new Date()): string | null => {
  const ahead = start.getTime() - now.getTime()
  if (Number.isNaN(ahead)) return 'The start time is not a valid date.'
  if (ahead < SCHEDULE_MIN_MS) return 'The start time must be at least 1 hour from now.'
  if (ahead > SCHEDULE_MAX_MS) return 'eBay schedules listings up to 3 weeks ahead: pick an earlier start time.'
  return null
}

export type ListingOptions = {
  /** Turns a photo id into a public JPEG URL eBay can download. */
  photoUrl: (id: number | string) => string
  /** When the listings go live. Written in UTC, as eBay reads it. */
  start: Date
  /** ZIP code the parts ship from. */
  postalCode: string
}

/** The scheduled listings CSV. Parts that fail checkEbayPart are left out and returned in `skipped`. */
export function buildEbayListingsCsv(parts: EbayPart[], { photoUrl, start, postalCode }: ListingOptions) {
  const scheduleTime = start.toISOString().slice(0, 19).replace('T', ' ')
  const rows: string[] = []
  const skipped: SkippedPart[] = []
  for (const p of parts) {
    const reasons = checkEbayPart(p)
    const shipping = ebayShippingFor(p)
    if (reasons.length || !shipping) {
      skipped.push({ sku: p.sku, reasons })
      continue
    }
    const urls: string[] = []
    for (const id of p.photoIds.slice(0, MAX_PHOTOS)) {
      const next = [...urls, photoUrl(id)].join('|')
      if (next.length > MAX_PHOTO_FIELD) break
      urls.push(photoUrl(id))
    }
    const pickup = shipping === 'pickup'
    const [weight, ...size] = (!pickup && packageOf(p)) || []
    // Whole ounces first, so 2.999 lb becomes 3 lb 0 oz and not 2 lb 16 oz.
    const ounces = weight === undefined ? undefined : Math.max(1, Math.ceil(weight * 16 - 1e-6))
    const row = [
      'Add',
      p.sku,
      p.ebayCategoryId ?? guessEbayCategory(p.partName),
      p.title,
      p.price,
      p.quantity ?? 1,
      urls.join('|'),
      EBAY_CONDITION_IDS[p.condition ?? 'Used'] ?? EBAY_CONDITION_IDS.Used,
      buildEbayDescription(p),
      'FixedPrice',
      'GTC',
      scheduleTime,
      postalCode,
      EBAY_POLICIES.shipping[shipping],
      EBAY_POLICIES.returns,
      pickup ? EBAY_POLICIES.payment.pickup : EBAY_POLICIES.payment.standard,
      ounces === undefined ? '' : Math.floor(ounces / 16),
      ounces === undefined ? '' : ounces % 16,
      ounces === undefined ? '' : 'lb',
      ...(size.length ? [...size].sort((a, b) => b - a).map((n) => Math.ceil(n)) : ['', '', '']),
      ...ebayItemSpecifics(p),
    ]
    rows.push(row.map(csvField).join(','))
  }
  const csv = [LISTING_COLUMNS.map(csvField).join(','), ...rows].join('\r\n') + '\r\n'
  return { csv, exported: rows.length, skipped }
}

// ---- from a Payload document ----

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- Payload documents
type Doc = Record<string, any>

const idOf = (v: unknown) => (v && typeof v === 'object' ? (v as Doc).id : v) as number | string

/** A part document (depth 0 or populated) → the fields the eBay helpers read. */
export const toEbayPart = (d: Doc): EbayPart => ({
  id: d.id,
  sku: d.sku,
  // Titles saved before the year fix can start with "0 " (no year known): drop it rather than send it to eBay.
  title: typeof d.title === 'string' ? d.title.replace(/^0\s+/, '') : d.title,
  partName: d.partName,
  ebayCategoryId: d.ebayCategoryId,
  condition: d.condition,
  price: d.price,
  quantity: d.quantity,
  description: d.description,
  make: d.make,
  model: d.model,
  oemNumber: d.oemNumber,
  partslinkNumber: d.partslinkNumber,
  manufacturer: d.manufacturer,
  position: d.position,
  yearFrom: d.yearFrom,
  yearTo: d.yearTo,
  fitments: d.fitments,
  ebayShipping: d.ebayShipping,
  packageWeight: d.packageWeight,
  packageLength: d.packageLength,
  packageWidth: d.packageWidth,
  packageHeight: d.packageHeight,
  photoIds: (d.photos ?? []).map(idOf).filter((v: unknown) => v !== null && v !== undefined),
})


export type EbayListState = 'on-ebay' | 'uploaded' | 'next-file' | 'not-ready' | 'off'

/**
 * Where the part stands with eBay, from what the site knows (no eBay call): its link, the "Already uploaded"
 * tick, and the same checks as the CSV export. Draft, Sold and Shipped parts are "off" (not for a new listing).
 */
export function ebayListState(d: Doc): { state: EbayListState; url?: string; reasons?: string[] } {
  const url = typeof d.ebayUrl === 'string' && /^https:\/\//.test(d.ebayUrl.trim()) ? d.ebayUrl.trim() : undefined
  if (url) return { state: 'on-ebay', url }
  if (d.ebayUploaded) return { state: 'uploaded' }
  if (d.status !== 'Ready' && d.status !== 'Listed') return { state: 'off' }
  const reasons = checkEbayPart(toEbayPart(d))
  return reasons.length ? { state: 'not-ready', reasons } : { state: 'next-file' }
}
