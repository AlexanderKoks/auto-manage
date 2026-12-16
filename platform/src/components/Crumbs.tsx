import Link from 'next/link'
import { localePath, type Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries'

/** Light breadcrumb band under the header on inner pages. The last item is the current page. */
export function Crumbs({ locale, t, items }: { locale: Locale; t: Dictionary; items: { label: string; href?: string }[] }) {
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      <ol className="wrap">
        <li>
          <Link href={localePath(locale)}>{t.nav.home}</Link>
        </li>
        {items.map((it) => (
          <li key={it.label}>
            {it.href ? <Link href={localePath(locale, it.href)}>{it.label}</Link> : <span aria-current="page">{it.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  )
}
