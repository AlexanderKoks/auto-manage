import 'server-only'
import { payloadClient } from '../payload'
import type { Locale } from '@/i18n/config'

type Consent = { smsConsent: boolean; consentText: string; locale: Locale; utm?: Record<string, string> }

/** Writes go through these functions only (server actions call them after validation). */
export async function createBooking(data: {
  service?: number
  preferredDate?: string
  timeSlot?: string
  vehicle?: string
  name: string
  phone: string
  email?: string
  message?: string
} & Consent) {
  const payload = await payloadClient()
  return payload.create({
    collection: 'bookings',
    overrideAccess: true,
    data: { ...data, consentAt: data.smsConsent ? new Date().toISOString() : undefined },
  })
}

export async function createLead(data: {
  type: 'part' | 'vehicle' | 'service' | 'trade-in' | 'general'
  part?: number
  name: string
  phone: string
  email?: string
  message?: string
} & Consent) {
  const payload = await payloadClient()
  return payload.create({
    collection: 'leads',
    overrideAccess: true,
    data: { ...data, consentAt: data.smsConsent ? new Date().toISOString() : undefined },
  })
}
