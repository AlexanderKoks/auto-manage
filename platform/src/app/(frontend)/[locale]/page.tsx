import Link from 'next/link'
import { localePath, type Locale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { listServices } from '@/lib/data/services'
import { searchParts } from '@/lib/data/parts'
import { getContacts, getHeroCar, getSettings } from '@/lib/data/settings'
import { getHomeContent } from '@/lib/data/pages'
import { Header } from '@/components/Header'
import { HeroDrive } from '@/components/HeroDrive'
import { PartCard } from '@/components/PartCard'
import { ServiceCard } from '@/components/ServiceCard'
import { MapEmbed } from '@/components/MapEmbed'
import { mediaUrl } from '@/lib/media'
import type { Media } from '@/payload-types'

export default async function Home({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params
  const t = getDictionary(locale)
  const [services, parts, car, s, h, c] = await Promise.all([
    listServices(locale),
    searchParts(locale, {}),
    getHeroCar(),
    getSettings(locale),
    getHomeContent(locale),
    getContacts(locale),
  ])
  const a = s.address
  const addr = [a?.street, a?.city, [a?.region, a?.zip].filter(Boolean).join(' ')].filter(Boolean).join(', ')
  const shop = typeof s.shopPhoto === 'object' && s.shopPhoto ? (s.shopPhoto as Media) : null
  const book = localePath(locale, '/book')
  return (
    <div className="pg">
      <Header locale={locale} t={t} />
      <main id="main" className="home">
        <section className="hero">
          <div className="wrap">
            <div className="copy">
              <div className="kicker">{h.heroKicker}</div>
              <h1>
                {h.title[0]}
                <br />
                <span className="ol">{h.title[1]}</span>
                <br />
                {h.title[2]}
              </h1>
              <p className="lead">{h.heroLead}</p>
              <div className="btn-row">
                <Link className="btn btn-red" href={book}>
                  {t.hero.ctaBook}
                </Link>
                {/* Placeholder phone, no call link, until Company settings → Show real contacts */}
                <a className="btn btn-call" href={c.tel ?? undefined}>
                  {h.call} {c.phone}
                </a>
              </div>
              <Link className="more" href={localePath(locale, '/parts')}>
                {h.findPart} →
              </Link>
            </div>
            <HeroDrive car={car} alt={h.carAlt} />
          </div>
        </section>

        <div className="stats wrap">
          {h.stats.map((x) => (
            <div key={x.v}>
              <b>{x.v}</b>
              <span>{x.l}</span>
              {h.statsPlaceholder && <small>{h.placeholder}</small>}
            </div>
          ))}
        </div>

        <section>
          <div className="wrap">
            <div className="sec-head">
              <div>
                <div className="kicker">{h.servicesKicker}</div>
                <h2>
                  {h.servicesTitle[0]} <span className="ol">{h.servicesTitle[1]}</span> {h.servicesTitle[2]}
                </h2>
              </div>
              <Link className="btn" href={localePath(locale, '/services')}>
                {h.allServices}
              </Link>
            </div>
            <div className="grid g3">
              {services.slice(0, 6).map((sv, i) => (
                <ServiceCard key={sv.id} s={sv} i={i} locale={locale} t={t} cta={sv.priceFrom != null ? h.book : h.ask} />
              ))}
            </div>
          </div>
        </section>

        <section className="alt">
          <div className="wrap split">
            {shop?.url ? (
              <img className="shop-photo" src={mediaUrl(shop, 'hero') ?? shop.url} alt={shop.alt || h.shopPhoto} width={shop.width ?? 800} height={shop.height ?? 1000} loading="lazy" />
            ) : (
              <div className="photo-slot" role="img" aria-label={h.shopPhoto}>
                <span>{h.shopPhoto}</span>
              </div>
            )}
            <div>
              <div className="kicker">{h.howKicker}</div>
              <h2>
                {h.howTitle[0]}
                <br />
                <span className="ol">{h.howTitle[1]}</span>
              </h2>
              <ol className="steps">
                {h.steps.map((st, i) => (
                  <li key={st.t}>
                    <span className="n">{String(i + 1).padStart(2, '0')}</span>
                    <div>
                      <h3>{st.t}</h3>
                      <p>{st.d}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <Link className="btn btn-red" href={book}>
                {h.bookDiag}
              </Link>
            </div>
          </div>
        </section>

        <section>
          <div className="wrap">
            <div className="sec-head">
              <div>
                <div className="kicker">{h.partsKicker}</div>
                <h2>{t.parts.title}</h2>
                <p>{h.partsLead}</p>
              </div>
              <Link className="btn" href={localePath(locale, '/parts')}>
                {t.hero.ctaParts}
              </Link>
            </div>
            <div className="grid g4">
              {parts.docs.slice(0, 4).map((p) => (
                <PartCard key={p.id} part={p} locale={locale} />
              ))}
            </div>
          </div>
        </section>

        <section className="alt">
          <div className="wrap">
            <div className="sec-head">
              <div>
                <div className="kicker">{h.reviewsKicker}</div>
                <h2>{h.reviewsTitle}</h2>
              </div>
              <div className="score">
                <b>{h.reviewsScore}</b>
                <span className="more">{h.readGoogle} ↗</span>
              </div>
            </div>
            <div className="grid g3">
              {h.reviewCards.map((r) => (
                <figure className="review" key={r.text}>
                  <div className="stars">★ {r.stars} / 5</div>
                  <blockquote>{r.text}</blockquote>
                  <figcaption>{r.meta}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        <section id="visit">
          <div className="wrap split">
            <div>
              <div className="kicker">{h.visitKicker}</div>
              <h2>
                {h.visitTitle[0]}
                <br />
                <span className="ol">{h.visitTitle[1]}</span>
              </h2>
              <dl className="facts">
                <div>
                  <dt>{h.address}</dt>
                  <dd>
                    {a?.street}, {a?.city}, {a?.region}
                  </dd>
                </div>
                <div>
                  <dt>{h.phone}</dt>
                  <dd>{c.phone}</dd>
                </div>
                {c.hours.map((x) => (
                  <div key={x.d}>
                    <dt>{x.d}</dt>
                    <dd>{x.h}</dd>
                  </div>
                ))}
              </dl>
              <p>{h.serving}</p>
              <div className="btn-row">
                <a
                  className="btn"
                  href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${a?.street ?? ''} ${a?.city ?? ''} ${a?.region ?? ''}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {h.directions}
                </a>
                <span className="btn">{h.callShop}</span>
              </div>
            </div>
            {s.showMap !== false && addr ? (
              <MapEmbed query={addr} label={addr} cta={h.showMap} />
            ) : (
              <div className="photo-slot map" role="img" aria-label={h.mapSlot}>
                <span>{h.mapSlot}</span>
              </div>
            )}
          </div>
        </section>

        <section className="cta-band">
          <div className="wrap">
            <div>
              <h2>
                {h.ctaTitle[0]}
                <br />
                <span className="ol">{h.ctaTitle[1]}</span>
              </h2>
              <p>{h.ctaLead}</p>
            </div>
            <div className="btn-row">
              <Link className="btn btn-red" href={book}>
                {t.hero.ctaBook}
              </Link>
              <span className="btn">{h.call}</span>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
