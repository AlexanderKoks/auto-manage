import Link from 'next/link'
import { LOCALES, localePath, type Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries'

const NAV = [
  { href: '/services', key: 'services' },
  { href: '/parts', key: 'parts' },
  { href: '/book', key: 'book' },
] as const

export function Header({ locale, t, path = '/' }: { locale: Locale; t: Dictionary; path?: string }) {
  return (
    <header className="header">
      <div className="wrap">
        <Link className="logo" href={localePath(locale)}>
          Mila <b>Auto</b> Service
        </Link>
        <nav className="nav" aria-label="Main">
          {NAV.map(({ href, key }) => (
            <Link key={href} href={localePath(locale, href)} aria-current={path.startsWith(href) ? 'page' : undefined}>
              {t.nav[key]}
            </Link>
          ))}
        </nav>
        <div className="lang" aria-label="Language">
          {LOCALES.map((l) => (
            <Link key={l} href={localePath(l, path)} hrefLang={l} aria-current={l === locale}>
              {l.toUpperCase()}
            </Link>
          ))}
        </div>
      </div>
    </header>
  )
}
