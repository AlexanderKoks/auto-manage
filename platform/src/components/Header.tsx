import Link from 'next/link'
import { LOCALES, localePath, type Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries'
import { getContacts, getSettings } from '@/lib/data/settings'
import { ThemeToggle } from './ThemeToggle'
import { ContactLink } from './ContactLink'

const NAV = [
  { href: '/services', key: 'services' },
  { href: '/parts', key: 'parts' },
  { href: '/#visit', key: 'contact' },
] as const

export async function Header({ locale, t, path = '/' }: { locale: Locale; t: Dictionary; path?: string }) {
  const [c, s] = await Promise.all([getContacts(locale), getSettings(locale)])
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
          Mila <b>Auto</b> Group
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
        {/* Placeholder phone, no call link, until Company settings → Show real contacts */}
        <a className="hphone" href={c.tel ?? undefined}>
          <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
            <path fill="currentColor" d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z" />
          </svg>
          {c.phone}
        </a>
        <Link className="btn btn-red hbook" href={localePath(locale, '/book')} aria-current={path.startsWith('/book') ? 'page' : undefined}>
          {t.nav.book}
        </Link>
        <details className="mnav">
          <summary aria-label="Menu">
            <span />
          </summary>
          <nav aria-label="Mobile">
            {links}
            <Link href={localePath(locale, '/book')}>{t.nav.book}</Link>
            <div className="lang" aria-label={t.nav.language}>
              {langs}
            </div>
          </nav>
        </details>
      </div>
    </header>
  )
}
