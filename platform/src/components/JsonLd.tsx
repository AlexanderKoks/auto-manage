import type { Setting } from '@/payload-types'
import { env } from '@/lib/env'
import { LEGAL_NAME } from '@/lib/company'

/** AutoRepair + AutoPartsStore markup (vehicle listing rich results were retired by Google in 2025). */
export function BusinessJsonLd({ s }: { s: Setting }) {
  const data = {
    '@context': 'https://schema.org',
    '@type': ['AutoRepair', 'AutoPartsStore'],
    name: s.businessName ?? 'Mila Auto',
    legalName: LEGAL_NAME,
    url: env.SITE_URL,
    logo: `${env.SITE_URL}/brand/icon-512.png`,
    image: `${env.SITE_URL}/brand/icon-512.png`,
    telephone: s.phone || undefined,
    address: {
      '@type': 'PostalAddress',
      streetAddress: s.address?.street,
      addressLocality: s.address?.city,
      addressRegion: s.address?.region,
      postalCode: s.address?.zip,
      addressCountry: 'US',
    },
  }
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />
}
