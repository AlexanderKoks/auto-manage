/**
 * eBay Seller Hub bulk upload: "Create new drafts" CSV built from parts in the site database.
 * Works without an eBay developer account: staff download the file in /admin and upload it in
 * Seller Hub → Reports → Uploads. The drafts are then checked and published in eBay's Drafts folder.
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
 * Header of eBay's "Create new drafts" template (Seller Hub → Reports → Uploads → Download template).
 * If eBay changes the template, compare it with a freshly downloaded one and update these lines only.
 */
export const DRAFT_INFO_LINES = [
  '#INFO,Version=0.0.2,Template= eBay-draft-listings-template_US',
  '#INFO Action and Category ID are required fields. 1) Set Action to Draft 2) Please find the category ID for your listings here: https://pages.ebay.com/sellerinformation/news/categorychanges.html',
  "#INFO After you've successfully uploaded your draft from the Seller Hub Reports tab, complete your drafts to active listings here: https://www.ebay.com/sh/lst/drafts",
  '#INFO',
]
export const DRAFT_COLUMNS = [
  'Action(SiteID=US|Country=US|Currency=USD|Version=1193|CC=UTF-8)',
  'Custom label (SKU)',
  'Category ID',
  'Title',
  'UPC',
  'Price',
  'Quantity',
  'Item photo URL',
  'Condition ID',
  'Description',
  'Format',
  // Item specifics: not in eBay's sample file, but the drafts upload carries "C:" columns into the draft.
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

/** Item specifics columns, in DRAFT_COLUMNS order. Brand: the aftermarket maker, else the car make (OEM part). */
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

export function checkEbayPart(p: EbayPart): string[] {
  const reasons: string[] = []
  if (!(p.ebayCategoryId ?? guessEbayCategory(p.partName))) reasons.push('no eBay category (set it on the part)')
  if (!p.photoIds.length) reasons.push('no photos')
  if (p.price == null) reasons.push('no price')
  if (!p.title) reasons.push('no title')
  return reasons
}

/**
 * The drafts CSV. photoUrl turns a photo id into a public JPEG URL eBay can download.
 * Parts that fail checkEbayPart are left out and returned in `skipped`.
 */
export function buildEbayDraftsCsv(parts: EbayPart[], photoUrl: (id: number | string) => string) {
  const rows: string[] = []
  const skipped: SkippedPart[] = []
  for (const p of parts) {
    const reasons = checkEbayPart(p)
    if (reasons.length) {
      skipped.push({ sku: p.sku, reasons })
      continue
    }
    const urls: string[] = []
    for (const id of p.photoIds.slice(0, MAX_PHOTOS)) {
      const next = [...urls, photoUrl(id)].join('|')
      if (next.length > MAX_PHOTO_FIELD) break
      urls.push(photoUrl(id))
    }
    const row = [
      'Draft',
      p.sku,
      p.ebayCategoryId ?? guessEbayCategory(p.partName),
      p.title,
      '',
      p.price,
      p.quantity ?? 1,
      urls.join('|'),
      EBAY_CONDITION_IDS[p.condition ?? 'Used'] ?? EBAY_CONDITION_IDS.Used,
      buildEbayDescription(p),
      'FixedPrice',
      ...ebayItemSpecifics(p),
    ]
    rows.push(row.map(csvField).join(','))
  }
  const width = DRAFT_COLUMNS.length
  const info = DRAFT_INFO_LINES.map((l) => {
    const cells = l.split(',')
    return [...cells.map(csvField), ...Array(Math.max(0, width - cells.length)).fill('')].join(',')
  })
  const csv = [...info, DRAFT_COLUMNS.map(csvField).join(','), ...rows].join('\r\n') + '\r\n'
  return { csv, exported: rows.length, skipped }
}
