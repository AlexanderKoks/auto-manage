import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'
import { publishedOrStaff, rolesOr, staffFieldOnly } from '../access/roles'
import { PART_CHECKS, readinessFields } from '../lib/readiness'
import { ebayListingsEndpoint } from '../endpoints/ebay'
import { ebayListState } from '../lib/ebay'

export const PART_STATUSES = ['Draft', 'Ready', 'Listed', 'Sold', 'Shipped'] as const
/** Statuses visible on the public site. */
export const PUBLIC_PART_STATUSES = ['Ready', 'Listed']

export const PART_CATEGORIES = ['lighting', 'body', 'engine', 'electrical', 'other'] as const
export type PartCategory = (typeof PART_CATEGORIES)[number]

/** Catalog group guessed from the part name; editors can override it. Keep in step with the backfill in migration parts_catalog. */
export const guessPartCategory = (name: unknown): PartCategory => {
  const n = String(name ?? '').toLowerCase()
  if (/light|lamp|led|bulb/.test(n)) return 'lighting'
  if (/fender|grille|bumper|molding|moulding|hood|door|panel|mirror|trim|quarter|spoiler/.test(n)) return 'body'
  if (/turbo|manifold|throttle|engine|intake|exhaust|pump|radiator|transmission/.test(n)) return 'engine'
  if (/module|sensor|switch|motor|ecu|harness|camera|radio|display/.test(n)) return 'electrical'
  return 'other'
}

const TITLE_MAX = 80 // eBay title limit

/**
 * "YYYY-YYYY Make Model Position PartName Extra OEM #". When it is over 80 chars it drops the extra,
 * then trailing words of the part name, so the part number is never cut in half.
 */
export const buildTitle = (d: Record<string, unknown>) => {
  // No year (empty or 0, as some imported parts have) = no year in the title, not a leading "0".
  const years = !d.yearFrom ? '' : d.yearTo && d.yearTo !== d.yearFrom ? `${d.yearFrom}-${d.yearTo}` : `${d.yearFrom}`
  const ref = d.oemNumber ? `OEM ${d.oemNumber}` : [d.manufacturer, d.partslinkNumber].filter(Boolean).join(' ')
  const make = (name: unknown, extra: unknown) =>
    [years, d.make, d.model, d.position, name, extra, ref].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()
  let title = make(d.partName, d.titleExtra)
  if (title.length <= TITLE_MAX) return title
  title = make(d.partName, undefined)
  if (title.length <= TITLE_MAX) return title
  const words = String(d.partName ?? '').split(/\s+/).filter(Boolean)
  const joiner = /^(and|with|&|for|of|-)$/i
  // First try cutting the part name before "with"/"and" ("Intake Manifold with Throttle Body and Fuel Rail" → "… with Throttle Body")
  for (let i = words.length - 1; i > 0; i--) {
    if (!joiner.test(words[i])) continue
    title = make(words.slice(0, i).join(' '), undefined)
    if (title.length <= TITLE_MAX) return title
  }
  // Then word by word
  title = make(d.partName, undefined)
  while (title.length > TITLE_MAX && words.length > 1) {
    words.pop()
    while (words.length > 1 && joiner.test(words[words.length - 1])) words.pop()
    title = make(words.join(' '), undefined)
  }
  return title.slice(0, TITLE_MAX).trim()
}

export const Parts: CollectionConfig = {
  slug: 'parts',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['photos', 'sku', 'title', 'price', 'status', 'ebayState', 'readiness', 'updatedAt'],
    listSearchableFields: ['sku', 'title', 'oemNumber', 'partslinkNumber'],
    group: 'Stock',
    description: 'Used and new parts. Draft = hidden; Ready or Listed = on the website. A part needs photos and a price to go on the site.',
    components: { beforeListTable: ['/components/admin/EbayExport#EbayExport'] },
  },
  endpoints: [ebayListingsEndpoint],
  access: {
    read: publishedOrStaff('status', PUBLIC_PART_STATUSES),
    create: rolesOr('parts-editor'),
    update: rolesOr('parts-editor'),
    delete: rolesOr(),
  },
  versions: { maxPerDoc: 20 },
  hooks: {
    beforeChange: [
      ({ data, req, originalDoc, operation }) => {
        const all = { ...originalDoc, ...data } // a partial update (bulk status change) has no photos in data
        // Staff edits only (the seed and scripts run without a user): no public part without photos and price.
        if (req.user && PUBLIC_PART_STATUSES.includes(all.status) && (!all.photos?.length || all.price == null))
          throw new APIError('To put a part on the website (Ready or Listed) add at least one photo and a price, or keep it as Draft.', 400, undefined, true)
        if (!data.titleOverride) data.title = buildTitle(data)
        if (!data.category) data.category = guessPartCategory(data.partName)
        // Starting description for a new part (English only, edit freely); other languages stay empty until written.
        if (operation === 'create' && !data.description && (req.locale ?? 'en') === 'en') {
          const ref = [data.oemNumber && `OEM ${data.oemNumber}`, data.partslinkNumber && `Partslink ${data.partslinkNumber}`].filter(Boolean).join(', ')
          data.description = [
            `${data.title}.`,
            `Condition: ${data.condition ?? 'Used'}${data.grade ? `, grade ${data.grade}` : ''}.`,
            ref && `Part number: ${ref}.`,
            'From our own stock, photographed in our shop in Dallas, TX.',
            'Please compare the part number with yours before buying, or send us your VIN and we will check the fit.',
          ]
            .filter(Boolean)
            .join(' ')
        }
        return data
      },
    ],
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'sku', type: 'text', required: true, unique: true, index: true, admin: { description: 'last6VIN-partcode-NN or MA-xxx' } },
        {
          name: 'status',
          type: 'select',
          required: true,
          defaultValue: 'Draft',
          index: true,
          options: [...PART_STATUSES],
          admin: { components: { Cell: '/components/admin/PartListCells#PartStatusCell' } },
        },
      ],
    },
    { name: 'title', type: 'text', admin: { readOnly: true, description: 'Built automatically (max 80 chars, eBay limit)' } },
    { name: 'titleOverride', type: 'checkbox', admin: { description: 'Edit the title by hand instead' } },
    {
      type: 'row',
      fields: [
        // Optional: some parts (valve covers, engine parts) are sold before the exact car is known; the readiness checklist flags them.
        { name: 'make', type: 'text', index: true, admin: { description: 'Empty if the car is not known yet' } },
        { name: 'model', type: 'text', index: true },
        { name: 'yearFrom', type: 'number' },
        { name: 'yearTo', type: 'number' },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'partName', type: 'text', required: true },
        {
          name: 'category',
          type: 'select',
          index: true,
          options: [
            { label: 'Lighting', value: 'lighting' },
            { label: 'Body panels & trim', value: 'body' },
            { label: 'Engine & turbo', value: 'engine' },
            { label: 'Electrical', value: 'electrical' },
            { label: 'Other', value: 'other' },
          ],
          admin: { description: 'Catalog group. Empty = guessed from the part name' },
        },
        { name: 'position', type: 'text', admin: { description: 'Front Left, Rear…' } },
        { name: 'titleExtra', type: 'text', admin: { description: 'Halogen, LED, Sedan…' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'oemNumber', type: 'text', index: true },
        { name: 'partslinkNumber', type: 'text' },
        { name: 'manufacturer', type: 'text', admin: { description: 'For aftermarket parts' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'condition', type: 'select', defaultValue: 'Used', options: ['New', 'Used', 'Remanufactured', 'For parts'] },
        {
          name: 'grade',
          type: 'select',
          options: [
            { label: 'A · like new', value: 'A' },
            { label: 'B · light wear', value: 'B' },
            { label: 'C · visible marks', value: 'C' },
          ],
          admin: { description: 'Used-part grade (proposal, confirm the scale with the shop)' },
        },
        { name: 'price', type: 'number', min: 0, admin: { components: { Cell: '/components/admin/PartListCells#PriceCell' } } },
        { name: 'quantity', type: 'number', defaultValue: 1, min: 0 },
      ],
    },
    {
      name: 'photos',
      type: 'upload',
      relationTo: 'media',
      hasMany: true,
      maxRows: 12,
      admin: { components: { Cell: '/components/admin/PartListCells#PhotoCell' } },
    },
    { name: 'diagram', type: 'upload', relationTo: 'media', admin: { description: 'Location diagram' } },
    {
      name: 'fitments',
      type: 'array',
      admin: { description: 'Other vehicles this part fits' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'make', type: 'text', required: true },
            { name: 'model', type: 'text', required: true },
            { name: 'yearFrom', type: 'number' },
            { name: 'yearTo', type: 'number' },
          ],
        },
        { name: 'notes', type: 'text' },
      ],
    },
    { name: 'description', type: 'textarea', localized: true },
    {
      type: 'collapsible',
      label: 'Packed for shipping (for the eBay file)',
      admin: { description: 'The part in its box. Not needed for pickup-only parts.' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'packageWeight', label: 'Weight, lb', type: 'number', min: 0 },
            { name: 'packageLength', label: 'Length, in', type: 'number', min: 0 },
            { name: 'packageWidth', label: 'Width, in', type: 'number', min: 0 },
            { name: 'packageHeight', label: 'Height, in', type: 'number', min: 0 },
          ],
        },
      ],
    },
    {
      // Computed on every read, not stored (no migration): link, "Already uploaded" tick and the CSV checks.
      name: 'ebayState',
      label: 'eBay',
      type: 'text',
      virtual: true,
      access: { read: staffFieldOnly },
      admin: {
        readOnly: true,
        position: 'sidebar',
        disableListFilter: true,
        components: {
          Cell: '/components/admin/PartListCells#EbayStateCell',
          Field: '/components/admin/PartListCells#EbayStateField',
        },
      },
      hooks: { afterRead: [({ data }) => JSON.stringify(ebayListState(data ?? {}))] },
    },
    { name: 'ebayUrl', type: 'text', admin: { position: 'sidebar' } },
    {
      name: 'ebayUploaded',
      label: 'Already uploaded to eBay',
      type: 'checkbox',
      defaultValue: false,
      access: { read: staffFieldOnly },
      admin: { position: 'sidebar', description: 'Leaves the part out of the next eBay file. Tick it after a successful upload; add the eBay link once the listing is live.' },
    },
    {
      name: 'ebayShipping',
      label: 'eBay shipping',
      type: 'select',
      options: [
        { label: 'Standard parcel', value: 'standard' },
        { label: 'Oversize: UPS or pickup', value: 'oversize' },
        { label: 'Local pickup only', value: 'pickup' },
      ],
      admin: { position: 'sidebar', description: 'Empty = standard or oversize by the packed size' },
    },
    {
      name: 'ebayCategoryId',
      label: 'eBay category ID',
      type: 'number',
      admin: { position: 'sidebar', description: 'For the eBay file. Empty = guessed from the part name (headlights, fenders, grilles…)' },
    },
    { name: 'donorVehicle', type: 'relationship', relationTo: 'vehicles', admin: { position: 'sidebar' } },
    // Internal fields: never readable by the public API.
    { name: 'location', type: 'text', access: { read: staffFieldOnly }, admin: { position: 'sidebar', description: 'Shelf / bin' } },
    { name: 'internalNotes', type: 'textarea', access: { read: staffFieldOnly }, admin: { position: 'sidebar' } },
    ...readinessFields(PART_CHECKS),
  ],
}
