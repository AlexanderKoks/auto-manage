import Link from 'next/link'
import { headers } from 'next/headers'
import { isLocale, localePath, type Locale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { getHomeDict } from '@/i18n/home'
import { Header } from '@/components/Header'

/** 404 inside the site layout. The locale comes from the x-locale header set by proxy.ts (not-found gets no params). */
export default async function NotFound() {
  const h0 = (await headers()).get('x-locale') ?? 'en'
  const locale: Locale = isLocale(h0) ? h0 : 'en'
  const t = getDictionary(locale)
  const h = getHomeDict(locale)
  return (
    <div className="light pg">
      <Header locale={locale} t={t} path="/404" />
      <main id="main">
        <section className="nf">
          <div className="wrap">
            <span className="nf-num" aria-hidden="true">
              404
            </span>
            <div className="kicker">{h.nfKicker}</div>
            <h1>
              {h.nfTitle[0]} <span className="ol">{h.nfTitle[1]}</span>
            </h1>
            <p className="lead">{h.nfLead}</p>
            <div className="btn-row">
              <Link className="btn btn-red" href={localePath(locale)}>
                {h.nfHome}
              </Link>
              <Link className="btn" href={localePath(locale, '/parts')}>
                {h.nfParts}
              </Link>
              <Link className="btn" href={localePath(locale, '/services')}>
                {h.nfServices}
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
