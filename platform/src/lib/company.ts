import type { Setting } from '@/payload-types'

/** Registered company name, for legal lines only. The brand on the site is "Mila Auto". */
export const LEGAL_NAME = 'Mila Auto Group LLC'

/** Google Maps route to the shop. */
export const directionsUrl = (a: Setting['address']) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent([a?.street, a?.city, a?.region, a?.zip].filter(Boolean).join(' '))}`
