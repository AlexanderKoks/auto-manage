import { describe, expect, it } from 'vitest'
import {
  buildEbayDraftsCsv,
  DRAFT_COLUMNS,
  EBAY_CATEGORIES,
  ebayItemSpecifics,
  ebayPlacement,
  guessEbayCategory,
  type EbayPart,
} from '@/lib/ebay'

const part = (over: Partial<EbayPart> = {}): EbayPart => ({
  id: 1,
  sku: 'KIA-261205-0001',
  title: '2023-2025 Kia Sportage Left Driver Side Headlight OEM 92101-DW',
  partName: 'Headlight',
  condition: 'Used',
  price: 250,
  quantity: 1,
  description: 'Clean lens, "no cracks", all tabs intact.',
  photoIds: [11, 12],
  ...over,
})

const url = (id: number | string) => `https://example.test/api/media/${id}/ebay.jpg`

describe('eBay category guess', () => {
  it('maps common part names, first rule wins', () => {
    expect(guessEbayCategory('Headlight Assembly')).toBe(EBAY_CATEGORIES.headlights.id)
    expect(guessEbayCategory('Tail Light')).toBe(EBAY_CATEGORIES.tailLights.id)
    expect(guessEbayCategory('Front Turn Signal Light')).toBe(EBAY_CATEGORIES.turnSignals.id)
    expect(guessEbayCategory('Hood Scoop Grille')).toBe(EBAY_CATEGORIES.grilles.id)
    expect(guessEbayCategory('Fender')).toBe(EBAY_CATEGORIES.fenders.id)
    expect(guessEbayCategory('Throttle Body')).toBe(EBAY_CATEGORIES.throttleBody.id)
    expect(guessEbayCategory('Exhaust Manifold with Oxygen Sensor')).toBe(EBAY_CATEGORIES.exhaustManifolds.id)
    expect(guessEbayCategory('Cylinder Head')).toBe(EBAY_CATEGORIES.cylinderHeads.id)
    expect(guessEbayCategory('Ignition Coil')).toBe(EBAY_CATEGORIES.ignitionCoils.id)
    expect(guessEbayCategory('Engine Air Filter Housing')).toBe(EBAY_CATEGORIES.airCleaners.id)
    expect(guessEbayCategory('Intake Manifold')).toBe(EBAY_CATEGORIES.intakeManifold.id)
    expect(guessEbayCategory('Upper Intake Manifold with Throttle Body')).toBe(EBAY_CATEGORIES.intakeManifold.id)
    expect(guessEbayCategory('Mystery bracket')).toBeNull()
  })
})

describe('eBay drafts CSV', () => {
  it('has the template header and one Draft row per part', () => {
    const { csv, exported, skipped } = buildEbayDraftsCsv([part()], url)
    const lines = csv.trim().split('\r\n')
    expect(lines[0].startsWith('#INFO')).toBe(true)
    expect(lines[4]).toBe(DRAFT_COLUMNS.join(','))
    expect(exported).toBe(1)
    expect(skipped).toEqual([])
    const row = lines[5]
    expect(row.startsWith('Draft,KIA-261205-0001,33710,')).toBe(true)
    expect(row).toContain(`${url(11)}|${url(12)}`)
    expect(row).toContain(',3000,') // Used
    expect(row).toContain('""no cracks""') // quotes doubled inside a quoted field
    expect(row).toContain(',FixedPrice,') // item specifics follow (empty here)
    // every #INFO line is padded to the same number of columns
    for (const l of lines.slice(0, 4)) expect(l.split(',').length).toBeGreaterThanOrEqual(DRAFT_COLUMNS.length)
  })

  it('uses a category set by hand and lists fitments in the description', () => {
    const { csv } = buildEbayDraftsCsv(
      [part({ partName: 'Bracket', ebayCategoryId: 12345, fitments: [{ make: 'BMW', model: '5 Series', yearFrom: 2017, yearTo: 2020 }] })],
      url,
    )
    expect(csv).toContain('Draft,KIA-261205-0001,12345,')
    expect(csv).toContain('<li>2017-2020 BMW 5 Series</li>')
  })

  it('keeps links to other sites out of the description', () => {
    const notes = '3.6L only. Verify VIN. https://shop.example.com/a/b-1'
    const { csv } = buildEbayDraftsCsv(
      [part({ description: 'See www.example.com or mail me@example.com. Fits 3.6L.', fitments: [{ make: 'Dodge', model: 'Charger', notes }, { make: 'Dodge', model: 'Dart', notes: 'https://example.com' }] })],
      url,
    )
    expect(csv).not.toContain('example.com')
    expect(csv).toContain('<li>Dodge Charger (3.6L only. Verify VIN.)</li><li>Dodge Dart</li>')
    expect(csv).toContain('Fits 3.6L.')
  })

  it('leaves out parts eBay would reject and says why', () => {
    const { exported, skipped } = buildEbayDraftsCsv([part({ sku: 'A', partName: 'Bracket' }), part({ sku: 'B', photoIds: [], price: null })], url)
    expect(exported).toBe(0)
    expect(skipped).toEqual([
      { sku: 'A', reasons: ['no eBay category (set it on the part)'] },
      { sku: 'B', reasons: ['no photos', 'no price'] },
    ])
  })
})

describe('eBay item specifics', () => {
  it('uses the car make as brand for OEM parts and the maker for aftermarket', () => {
    const oem = part({ make: 'Kia', oemNumber: '92101-DW', position: 'Front Left' })
    expect(ebayItemSpecifics(oem)).toEqual(['Kia', '92101-DW', '92101-DW', '', 'Front|Left'])
    const aftermarket = part({ make: 'Honda', manufacturer: 'Tong Yang', partslinkNumber: 'HO1241186' })
    expect(ebayItemSpecifics(aftermarket)).toEqual(['Tong Yang', 'HO1241186', '', 'HO1241186', ''])
  })

  it('maps positions to eBay placement values', () => {
    expect(ebayPlacement('Rear, RH')).toBe('Rear|Right')
    expect(ebayPlacement('driver side front')).toBe('Front|Left')
    expect(ebayPlacement(null)).toBe('')
  })

  it('puts them in the row under the C: headers', () => {
    const { csv } = buildEbayDraftsCsv([part({ make: 'Kia', oemNumber: '92101-DW', position: 'Left' })], url)
    const lines = csv.trim().split('\r\n')
    expect(lines[4].endsWith('C:Brand,C:Manufacturer Part Number,C:OE/OEM Part Number,C:Interchange Part Number,C:Placement on Vehicle')).toBe(true)
    expect(lines[5].endsWith('FixedPrice,Kia,92101-DW,92101-DW,,Left')).toBe(true)
  })
})

describe('part title without a year', () => {
  it('does not start with "0"', async () => {
    const { buildTitle } = await import('@/collections/Parts')
    expect(buildTitle({ yearFrom: 0, make: 'Volkswagen', partName: 'Throttle Body', oemNumber: '06F133062AG' })).toBe(
      'Volkswagen Throttle Body OEM 06F133062AG',
    )
  })
})
