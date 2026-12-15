export const LOCALES = ['en', 'es', 'ru'] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = 'en'
export const isLocale = (v: string | undefined): v is Locale => LOCALES.includes(v as Locale)

/** English lives at the root (/services), other languages under a prefix (/es/services). */
export const localePath = (locale: Locale, path = '/') => {
  const p = path.startsWith('/') ? path : `/${path}`
  if (locale === DEFAULT_LOCALE) return p
  return p === '/' ? `/${locale}` : `/${locale}${p}`
}
