import { getPayload, Payload } from 'payload'
import config from '@/payload.config'
import { describe, it, beforeAll, expect } from 'vitest'

let payload: Payload

describe('public access rules', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
  })

  it('anonymous users see only Ready/Listed parts and no internal fields', async () => {
    const res = await payload.find({ collection: 'parts', overrideAccess: false, limit: 100 })
    for (const p of res.docs) {
      expect(['Ready', 'Listed']).toContain(p.status)
      expect(p).not.toHaveProperty('internalNotes')
      expect(p).not.toHaveProperty('location')
    }
  })

  it('anonymous users cannot read bookings or leads', async () => {
    await expect(payload.find({ collection: 'bookings', overrideAccess: false })).rejects.toThrow()
    await expect(payload.find({ collection: 'leads', overrideAccess: false })).rejects.toThrow()
  })
})
