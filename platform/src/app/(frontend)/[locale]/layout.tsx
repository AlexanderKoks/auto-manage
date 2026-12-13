import type { Metadata } from 'next'
import { Exo_2 } from 'next/font/google'
import { notFound } from 'next/navigation'
import '../styles.css'
import { isLocale, LOCALES, localePath, type Locale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { getSettings } from '@/lib/data/settings'
import { env } from '@/lib/env'
import { Footer } from '@/components/Footer'
import { BusinessJsonLd } from '@/components/JsonLd'

const exo = Exo_2({ subsets: ['latin', 'cyrillic'], variable: '--font-exo2', display: 'swap' })

export const revalidate = 60

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const l = (isLocale(locale) ? locale : 'en') as Locale
  return {
    metadataBase: new URL(env.SITE_URL),
    title: { default: 'Mila Auto Service · Auto repair & used parts in Dallas', template: '%s · Mila Auto Service' },
    description: 'Auto repair, diagnostics, body work and quality used OEM parts in Dallas, TX.',
    robots: env.isPilot ? { index: false, follow: false } : undefined,
    alternates: {
      canonical: localePath(l, '/'),
      languages: Object.fromEntries(LOCALES.map((x) => [x, localePath(x, '/')])),
    },
  }
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  if (!isLocale(locale)) notFound()
  const t = getDictionary(locale)
  const settings = await getSettings(locale)
  return (
    <html lang={locale} className={exo.variable}>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        {env.isPilot && <div className="pilot">{t.pilotBanner}</div>}
        {children}
        <Footer t={t} s={settings} />
        <BusinessJsonLd s={settings} />
      </body>
    </html>
  )
}
