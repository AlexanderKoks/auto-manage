import { getPayload, Payload } from 'payload'
import config from '@/payload.config'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

let payload: Payload
let id: number | string

describe('part hooks on a partial update', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    const doc = await payload.create({
      collection: 'parts',
      data: { sku: `TEST-HOOKS-${Date.now()}`, status: 'Draft', make: 'Kia', model: 'Sportage', yearFrom: 2023, yearTo: 2025, partName: 'Headlight', oemNumber: '92101-DW' },
    })
    id = doc.id
  })
  afterAll(async () => {
    if (id) await payload.delete({ collection: 'parts', id })
  })

  it('keeps the title and category when only another field changes', async () => {
    const before = await payload.findByID({ collection: 'parts', id })
    expect(before.title).toBe('2023-2025 Kia Sportage Headlight OEM 92101-DW')
    expect(before.category).toBe('lighting')
    const after = await payload.update({ collection: 'parts', id, data: { ebayCategoryId: 33710 } })
    expect(after.title).toBe(before.title)
    expect(after.category).toBe('lighting')
  })
})
