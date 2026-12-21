import Link from 'next/link'
import { localePath, type Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries'
import { getHomeDict } from '@/i18n/home'
import { getContacts } from '@/lib/data/settings'
import type { Setting } from '@/payload-types'

export async function Footer({ t, s, locale }: { t: Dictionary; s: Setting; locale: Locale }) {
  const c = await getContacts(locale)
  const a = s.address
  const h = getHomeDict(locale)
  return (
    <footer className="footer">
      <div className="wrap cols">
        <div>
          <Link className="logo" href={localePath(locale)}>
            Mila <b>Auto</b> Group
          </Link>
          <p>{h.footerAbout}</p>
          {/* Car sales are on the dealer site (Settings → Website → Cars for sale link) */}
          {s.carsForSaleUrl && (
            <a href={s.carsForSaleUrl} target="_blank" rel="noopener">
              {t.nav.cars} ↗<span className="sr-only"> {t.nav.newTab}</span>
            </a>
          )}
        </div>
        <div>
          <h3>{t.nav.services}</h3>
          <Link href={localePath(locale, '/services')}>{h.allServices}</Link>
          <Link href={localePath(locale, '/book')}>{t.nav.book}</Link>
        </div>
        <div>
          <h3>{t.nav.parts}</h3>
          <Link href={localePath(locale, '/parts')}>{h.catalog}</Link>
          <span>{h.ebayStore} ↗</span>
          <Link href={localePath(locale, '/parts')}>{h.askPart}</Link>
        </div>
        <div>
          <h3>{h.footerVisit}</h3>
          <p>
            {a?.street}
            <br />
            {a?.city}, {a?.region} {a?.zip}
            <br />
            <b>{c.tel ? <a href={c.tel}>{c.phone}</a> : c.phone}</b>
            <br />
            {c.hours.map((x) => `${x.d} ${x.h}`).join(' · ')}
          </p>
        </div>
      </div>
      <div className="wrap legal">
        © {new Date().getFullYear()} Mila Auto Group LLC. {t.footer.rights}
      </div>
    </footer>
  )
}
