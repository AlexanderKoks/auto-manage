import type { MetadataRoute } from 'next'
import { LOCALES, localePath } from '@/i18n/config'
import { env } from '@/lib/env'
import { listServices } from '@/lib/data/services'
import { searchParts } from '@/lib/data/parts'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [services, parts] = await Promise.all([listServices('en'), searchParts('en', {})])
  const paths = ['/', '/services', '/parts', '/book', ...services.map((s) => `/services/${s.slug}`), ...parts.docs.map((p) => `/parts/${encodeURIComponent(p.sku)}`)]
  return paths.map((p) => ({
    url: `${env.SITE_URL}${localePath('en', p)}`,
    alternates: { languages: Object.fromEntries(LOCALES.map((l) => [l, `${env.SITE_URL}${localePath(l, p)}`])) },
  }))
}
