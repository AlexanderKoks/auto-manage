import { describe, expect, it } from 'vitest'
import {
  buildEbayListingsCsv,
  checkStart,
  EBAY_CATEGORIES,
  EBAY_POLICIES,
  ebayItemSpecifics,
  ebayListState,
  ebayPlacement,
  ebayShippingFor,
  guessEbayCategory,
  LISTING_COLUMNS,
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
  packageWeight: 13,
  packageLength: 34,
  packageWidth: 18,
  packageHeight: 16,
  ...over,
})

const url = (id: number | string) => `https://example.test/api/media/${id}/ebay.jpg`
const options = { photoUrl: url, start: new Date('2027-01-12T18:00:00Z'), postalCode: '75243' }
/** The first data row as { column: value }; fine for rows without commas or quotes inside a field. */
const firstRow = (csv: string) => {
  const [header, row] = csv.trim().split('\r\n').map((l) => l.split(','))
  return Object.fromEntries(header.map((h, i) => [h, row[i]]))
}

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

describe('eBay scheduled listings CSV', () => {
  it('has the header eBay accepted and one Add row per part', () => {
    const { csv, exported, skipped } = buildEbayListingsCsv([part()], options)
    const lines = csv.trim().split('\r\n')
    expect(lines[0]).toBe(LISTING_COLUMNS.join(','))
    expect(lines[0]).toContain('SiteID=eBayMotors')
    expect(lines).toHaveLength(2)
    expect(exported).toBe(1)
    expect(skipped).toEqual([])
    expect(lines[1].startsWith('Add,KIA-261205-0001,33710,')).toBe(true)
    expect(lines[1]).toContain('""no cracks""') // quotes doubled inside a quoted field
  })

  it('fills schedule, place, policies and package', () => {
    const { csv } = buildEbayListingsCsv([part({ description: 'Clean lens' })], options)
    expect(firstRow(csv)).toMatchObject({
      'Start price': '250',
      'Item photo URL': `${url(11)}|${url(12)}`,
      'Condition ID': '3000',
      Format: 'FixedPrice',
      Duration: 'GTC',
      'Schedule Time': '2027-01-12 18:00:00',
      PostalCode: '75243',
      'Shipping profile name': EBAY_POLICIES.shipping.standard,
      'Return profile name': EBAY_POLICIES.returns,
      'Payment profile name': EBAY_POLICIES.payment.standard,
      WeightMajor: '13',
      WeightMinor: '0',
      WeightUnit: 'lb',
      PackageLength: '34',
      PackageWidth: '18',
      PackageDepth: '16',
    })
  })

  it('writes part pounds as ounces', () => {
    const weight = (packageWeight: number) => {
      const row = firstRow(buildEbayListingsCsv([part({ description: 'x', packageWeight })], options).csv)
      return [row.WeightMajor, row.WeightMinor]
    }
    expect(weight(1.5)).toEqual(['1', '8'])
    expect(weight(2.999)).toEqual(['3', '0'])
  })

  it('pickup only: own policies, no package needed, a new part is fine', () => {
    const p = part({ description: 'x', condition: 'New', ebayShipping: 'pickup', packageWeight: null })
    expect(firstRow(buildEbayListingsCsv([p], options).csv)).toMatchObject({
      'Shipping profile name': EBAY_POLICIES.shipping.pickup,
      'Payment profile name': EBAY_POLICIES.payment.pickup,
      WeightMajor: '',
      WeightUnit: '',
      PackageLength: '',
    })
  })

  it('uses a category set by hand and lists fitments in the description', () => {
    const { csv } = buildEbayListingsCsv(
      [part({ partName: 'Bracket', ebayCategoryId: 12345, fitments: [{ make: 'BMW', model: '5 Series', yearFrom: 2017, yearTo: 2020 }] })],
      options,
    )
    expect(csv).toContain('Add,KIA-261205-0001,12345,')
    expect(csv).toContain('<li>2017-2020 BMW 5 Series</li>')
  })

  it('keeps links to other sites out of the description', () => {
    const notes = '3.6L only. Verify VIN. https://shop.example.com/a/b-1'
    const { csv } = buildEbayListingsCsv(
      [part({ description: 'See www.example.com or mail me@example.com. Fits 3.6L.', fitments: [{ make: 'Dodge', model: 'Charger', notes }, { make: 'Dodge', model: 'Dart', notes: 'https://example.com' }] })],
      options,
    )
    expect(csv).not.toContain('example.com')
    expect(csv).toContain('<li>Dodge Charger (3.6L only. Verify VIN.)</li><li>Dodge Dart</li>')
    expect(csv).toContain('Fits 3.6L.')
  })

  it('leaves out parts eBay would reject and says why', () => {
    const { exported, skipped } = buildEbayListingsCsv([part({ sku: 'A', partName: 'Bracket' }), part({ sku: 'B', photoIds: [], price: null })], options)
    expect(exported).toBe(0)
    expect(skipped).toEqual([
      { sku: 'A', reasons: ['no eBay category (set it on the part)'] },
      { sku: 'B', reasons: ['no photos', 'no price'] },
    ])
    const reasons = (over: Partial<EbayPart>) => buildEbayListingsCsv([part(over)], options).skipped[0]?.reasons
    expect(reasons({ packageHeight: null })).toEqual(['no packed weight and size'])
    expect(reasons({ packageWeight: 0 })).toEqual(['no packed weight and size'])
    expect(reasons({ quantity: 0 })).toEqual(['quantity is 0'])
    expect(reasons({ condition: 'New' })?.[0]).toMatch(/free returns/)
    expect(reasons({ ebayShipping: 'standard', packageWeight: 25, packageLength: 37, packageWidth: 27, packageHeight: 14 })?.[0]).toMatch(/too big/)
  })
})

describe('eBay shipping policy by packed size', () => {
  const by = (packageWeight: number, packageLength: number, packageWidth: number, packageHeight: number) =>
    ebayShippingFor(part({ packageWeight, packageLength, packageWidth, packageHeight }))
  it('matches the uploads eBay accepted and refused on 2026-12-24', () => {
    expect(by(13, 34, 18, 16)).toBe('standard') // Rogue headlight
    expect(by(36, 28, 18, 18)).toBe('standard') // cylinder head
    expect(by(25, 37, 27, 14)).toBe('oversize') // Sportage headlight: refused as a standard parcel
    expect(by(11, 53, 39, 6)).toBe('oversize') // Civic fender: over 130 in length + girth
    expect(by(11, 6, 39, 53)).toBe('oversize') // the order of the sides does not matter
  })
  it('keeps the choice made on the part', () => {
    expect(ebayShippingFor(part({ ebayShipping: 'oversize' }))).toBe('oversize')
  })
})

describe('eBay start time', () => {
  const now = new Date('2026-12-24T18:00:00Z')
  it('allows 1 hour to 3 weeks ahead', () => {
    expect(checkStart(new Date('2026-12-31T18:00:00Z'), now)).toBeNull()
    expect(checkStart(new Date('2026-12-24T18:30:00Z'), now)).toMatch(/1 hour/)
    expect(checkStart(new Date('2027-01-20T18:00:00Z'), now)).toMatch(/3 weeks/)
    expect(checkStart(new Date(NaN), now)).toMatch(/valid date/)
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
    const { csv } = buildEbayListingsCsv([part({ make: 'Kia', oemNumber: '92101-DW', position: 'Left' })], options)
    const lines = csv.trim().split('\r\n')
    expect(lines[0].endsWith('C:Brand,C:Manufacturer Part Number,C:OE/OEM Part Number,C:Interchange Part Number,C:Placement on Vehicle')).toBe(true)
    expect(lines[1].endsWith(',34,18,16,Kia,92101-DW,92101-DW,,Left')).toBe(true)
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

describe('ebayListState', () => {
  const ready = {
    id: 1, sku: 'X', status: 'Ready', title: 'T', partName: 'Headlight', price: 50, condition: 'Used', photos: [1],
    packageWeight: 5, packageLength: 20, packageWidth: 12, packageHeight: 10,
  }
  it('link first, then the uploaded tick, then the CSV checks', () => {
    expect(ebayListState({ ...ready, ebayUrl: 'https://www.ebay.com/itm/1', ebayUploaded: true })).toEqual({ state: 'on-ebay', url: 'https://www.ebay.com/itm/1' })
    expect(ebayListState({ ...ready, ebayUploaded: true }).state).toBe('uploaded')
    expect(ebayListState(ready).state).toBe('next-file')
    expect(ebayListState({ ...ready, price: null })).toEqual({ state: 'not-ready', reasons: ['no price'] })
  })
  it('Draft, Sold and Shipped are not for a new listing; a non-https link is ignored', () => {
    for (const status of ['Draft', 'Sold', 'Shipped']) expect(ebayListState({ ...ready, status }).state).toBe('off')
    expect(ebayListState({ ...ready, ebayUrl: 'javascript:alert(1)' }).state).toBe('next-file')
  })
})
