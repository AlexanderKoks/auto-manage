import Link from 'next/link'
import { LOCALES, localePath, type Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries'
import { getContacts, getSettings } from '@/lib/data/settings'
import { ThemeToggle } from './ThemeToggle'
import { ContactLink } from './ContactLink'
import { CallButton } from './CallButton'
import { getHomeDict } from '@/i18n/home'

const NAV = [
  { href: '/services', key: 'services' },
  { href: '/parts', key: 'parts' },
  { href: '/#visit', key: 'contact' },
] as const

export async function Header({ locale, t, path = '/' }: { locale: Locale; t: Dictionary; path?: string }) {
  const [c, s] = await Promise.all([getContacts(locale), getSettings(locale)])
  const h = getHomeDict(locale)
  const links = [
    ...NAV.map(({ href, key }) =>
      href === '/#visit' ? (
        <ContactLink key={href} href={localePath(locale, href)} label={t.nav[key]} />
      ) : (
        <Link key={href} href={localePath(locale, href)} aria-current={path.startsWith(href) ? 'page' : undefined}>
          {t.nav[key]}
        </Link>
      ),
    ),
    // Car sales live on the dealer site, not here (Settings → Website → Cars for sale link)
    s.carsForSaleUrl ? (
      <a key="cars" href={s.carsForSaleUrl} target="_blank" rel="noopener">
        {t.nav.cars} <span aria-hidden="true">↗</span>
        <span className="sr-only"> {t.nav.newTab}</span>
      </a>
    ) : null,
  ]
  const langs = LOCALES.map((l) => (
  <Link key={l} href={localePath(l, path)} hrefLang={l} aria-current={l === locale}>
    {l.toUpperCase()}
  </Link>
          ))
  return (
    <header className="header">
      <div className="wrap">
        <Link className="logo" href={localePath(locale)}>
          Mila <b>Auto</b>
        </Link>
        <nav className="nav" aria-label="Main">
          {links}
        </nav>
        <div className="hicons">
          <div className="lang" aria-label={t.nav.language}>
            {langs}
          </div>
          <ThemeToggle label={t.nav.theme} />
        </div>
        <CallButton c={c} label={h.call} className="hcall" />
        <details className="mnav">
          <summary aria-label="Menu">
            <span />
          </summary>
          <nav aria-label="Mobile">
            {links}
            <a href={c.tel ?? undefined}>
              {h.call} {c.phone}
            </a>
            <div className="lang" aria-label={t.nav.language}>
              {langs}
            </div>
          </nav>
        </details>
      </div>
    </header>
  )
}
