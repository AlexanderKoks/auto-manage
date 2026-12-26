import type { Metadata } from 'next'
import { Exo_2, Oxanium, Sarabun } from 'next/font/google'
import { notFound } from 'next/navigation'
import '../styles.css'
import { isLocale, LOCALES, localePath, type Locale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { getContacts, getSettings } from '@/lib/data/settings'
import { directionsUrl } from '@/lib/company'
import { env } from '@/lib/env'
import { CallButton } from '@/components/CallButton'
import { Footer } from '@/components/Footer'
import { getHomeDict } from '@/i18n/home'
import { BusinessJsonLd } from '@/components/JsonLd'
import { THEME_SCRIPT } from '@/components/ThemeToggle'

// Oxanium (headings) and Sarabun (body) come from the ShiftUp style extraction. Neither has Cyrillic,
// so Exo 2 stays loaded as the fallback for the RU locale (see the font stacks in styles.css).
const exo = Exo_2({ subsets: ['latin', 'cyrillic'], variable: '--font-exo2', display: 'swap' })
const oxanium = Oxanium({ subsets: ['latin', 'latin-ext'], weight: ['500', '600', '700'], variable: '--font-oxanium', display: 'swap' })
const sarabun = Sarabun({ subsets: ['latin', 'latin-ext'], weight: ['400', '600'], variable: '--font-sarabun', display: 'swap' })

export const revalidate = 60

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const l = (isLocale(locale) ? locale : 'en') as Locale
  return {
    metadataBase: new URL(env.SITE_URL),
    title: { default: 'Mila Auto · Auto repair & used parts in Dallas', template: '%s · Mila Auto' },
    description: 'Auto repair, diagnostics, body work and quality used OEM parts in Dallas, TX.',
    robots: env.isIndexable ? undefined : { index: false, follow: false },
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
  const h = getHomeDict(locale)
  const [settings, contacts] = await Promise.all([getSettings(locale), getContacts(locale)])
  return (
    <html lang={locale} className={`${exo.variable} ${oxanium.variable} ${sarabun.variable}`} suppressHydrationWarning>
      {/* No <head> element here: React 19.2 can lose its place in the page when hydration restarts inside <head>,
          and then rebuilds the whole page (error #418). Next fills the head itself. */}
      <body>
        {/* First in the body, so the saved theme is applied before anything is painted */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <a className="skip" href="#main">
          Skip to content
        </a>
        {env.isPilot && <div className="pilot">{t.pilotBanner}</div>}
        {env.isTest && <div className="pilot test">{t.testBanner}</div>}
        {children}
        <Footer t={t} s={settings} locale={locale} />
        {/* Mobile: call and route always in reach */}
        <div className="mbar">
          <CallButton c={contacts} label={h.call} />
          <a className="btn" href={directionsUrl(settings.address)} target="_blank" rel="noopener noreferrer">
            {h.directions}
          </a>
        </div>
        <BusinessJsonLd s={settings} />
      </body>
    </html>
  )
}
