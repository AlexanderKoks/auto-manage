import Link from 'next/link'
import { LOCALES, localePath, type Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries'

export function Header({ locale, t, path = '/' }: { locale: Locale; t: Dictionary; path?: string }) {
  return (
    <header className="header">
      <div className="wrap">
        <Link className="logo" href={localePath(locale)}>
          Mila <b>Auto</b> Service
        </Link>
        <nav className="nav" aria-label="Main">
          <Link href={localePath(locale, '/services')}>{t.nav.services}</Link>
          <Link href={localePath(locale, '/parts')}>{t.nav.parts}</Link>
          <Link href={localePath(locale, '/book')}>{t.nav.book}</Link>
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
