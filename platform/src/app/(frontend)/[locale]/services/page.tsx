import type { Metadata } from 'next'
import Link from 'next/link'
import { localePath, type Locale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { getServicesDict } from '@/i18n/services'
import { listServices } from '@/lib/data/services'
import { getContacts } from '@/lib/data/settings'
import { CallButton } from '@/components/CallButton'
import { Header } from '@/components/Header'
import { Crumbs } from '@/components/Crumbs'
import { serviceTime } from '@/components/ServiceCard'
import { ServiceShop, type ShopService } from '@/components/service-shop/ServiceShop'
import { getShopDict } from '@/i18n/shop'

const CATS = ['maintenance', 'repair', 'body'] as const
type Cat = (typeof CATS)[number]

type P = { params: Promise<{ locale: Locale }>; searchParams: Promise<{ cat?: string }> }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params
  return { title: getServicesDict(locale).title, alternates: { canonical: localePath(locale, '/services') } }
}

export default async function ServicesPage({ params, searchParams }: P) {
  const { locale } = await params
  const c = await getContacts(locale)
  const { cat: rawCat } = await searchParams
  const cat = CATS.includes(rawCat as Cat) ? (rawCat as Cat) : null
  const t = getDictionary(locale)
  const d = getServicesDict(locale)
  const all = await listServices(locale)
  const shown = cat ? all.filter((s) => (s.category ?? 'repair') === cat) : all
  const base = localePath(locale, '/services')
  const tabs: { key: Cat | null; label: string; n: number }[] = [
    { key: null, label: d.all, n: all.length },
    ...CATS.map((c) => ({ key: c, label: d.cats[c], n: all.filter((s) => (s.category ?? 'repair') === c).length })).filter((x) => x.n > 0),
  ]
  const inShop = Object.fromEntries(
    all.map((s): [string, ShopService] => [
      s.slug ?? '',
      {
        title: s.title ?? '',
        summary: s.summary ?? '',
        price: s.priceFrom != null ? `${t.services.from} $${s.priceFrom}` : t.services.quote,
        time: serviceTime(s, t.services.minutes, d.afterInspection),
        includes: (s.includes ?? []).map((x) => x.item),
        signs: (s.signs ?? []).slice(0, 4).map((x) => x.item),
        href: localePath(locale, `/services/${s.slug}`),
      },
    ]),
  )
  return (
    <div className="light pg">
      <Header locale={locale} t={t} path="/services" />
      <Crumbs locale={locale} t={t} items={[{ label: t.nav.services }]} />
      <main id="main">
        <ServiceShop services={inShop} t={getShopDict(locale)} labels={{ price: d.price, time: d.time, includes: d.includedKicker, signs: d.signsTitle, call: d.call }} contacts={{ phone: c.phone, tel: c.tel }} />
        <section className="svc-top">
          <div className="wrap">
            <div className="svc-intro">
              <div>
                <div className="kicker">{d.kicker}</div>
                <h1>{d.title}</h1>
                <p className="lead">{d.lead}</p>
              </div>
              <ul className="badges">
                {d.badges.map((b, i) => (
                  <li key={b}>
                    <span>{b}</span>
                    {i === 2 && <em>{d.placeholder}</em>}
                  </li>
                ))}
              </ul>
            </div>
            <nav className="tabs" aria-label={d.title}>
              {tabs.map((tb) => (
                <Link
                  key={tb.key ?? 'all'}
                  href={tb.key ? `${base}?cat=${tb.key}` : base}
                  aria-current={tb.key === cat ? 'page' : undefined}
                  scroll={false}
                >
                  {tb.label}
                  {tb.key === null && <> · {tb.n}</>}
                </Link>
              ))}
            </nav>
            {shown.length === 0 ? (
              <p>{d.empty}</p>
            ) : (
              <ol className="svc-rows">
                {shown.map((s) => {
                  const i = all.indexOf(s)
                  const href = localePath(locale, `/services/${s.slug}`)
                  const priced = s.priceFrom != null
                  return (
                    <li key={s.id}>
                      <span className="num">{String(i + 1).padStart(2, '0')}</span>
                      <div className="what">
                        <h2>
                          <Link href={href}>{s.title}</Link>
                        </h2>
                        {s.summary && <p>{s.summary}</p>}
                      </div>
                      <div className="inc">
                        {!!s.includes?.length && (
                          <>
                            <b>{d.includes}</b>
                            <ul>
                              {s.includes.slice(0, 3).map((x) => (
                                <li key={x.id}>{x.item}</li>
                              ))}
                            </ul>
                          </>
                        )}
                      </div>
                      <div className="time">
                        <b>{d.time}</b>
                        <span>{serviceTime(s, t.services.minutes, d.afterInspection)}</span>
                      </div>
                      <div className="buy">
                        <span className={priced ? 'price' : 'price q'}>{priced ? `${t.services.from} $${s.priceFrom}` : t.services.quote}</span>
                        <span className="acts">
                          <Link className="mini" href={href}>
                            {d.details}
                          </Link>
                        </span>
                      </div>
                    </li>
                  )
                })}
              </ol>
            )}
            <div className="unsure">
              <div>
                <h2>{d.unsureTitle}</h2>
                <p>{d.unsureLead}</p>
              </div>
              <CallButton c={c} label={d.call} />
            </div>
          </div>
        </section>
        <section className="svc-prices">
          <div className="wrap">
            <div className="kicker">{d.pricesKicker}</div>
            <h2>{d.pricesTitle}</h2>
            <div className="grid g3">
              {d.prices.map((p, i) => (
                <div key={p.t} className="card">
                  <span className="num">{String(i + 1).padStart(2, '0')}</span>
                  <h3>{p.t}</h3>
                  <p className="mute">{p.d}</p>
                  {'ph' in p && p.ph && <em className="ph-note">{p.ph}</em>}
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="cta-band">
          <div className="wrap">
            <div>
              <h2>{d.callTitle}</h2>
              <p>{d.callLead}</p>
            </div>
            <div className="btn-row">
              <CallButton c={c} label={d.call} />
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
