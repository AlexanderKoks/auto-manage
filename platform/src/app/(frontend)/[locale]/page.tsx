import Link from 'next/link'
import { localePath, type Locale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { listServices } from '@/lib/data/services'
import { searchParts } from '@/lib/data/parts'
import { Header } from '@/components/Header'
import { PartCard } from '@/components/PartCard'
import { ServiceCard } from '@/components/ServiceCard'

export default async function Home({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params
  const t = getDictionary(locale)
  const [services, parts] = await Promise.all([listServices(locale), searchParts(locale, {})])
  return (
    <>
      <Header locale={locale} t={t} />
      <main id="main">
        <section className="hero">
          <div className="wrap">
            <div className="copy">
            <div className="kicker">{t.hero.kicker}</div>
            <h1>{t.hero.title}</h1>
            <p className="lead">{t.hero.lead}</p>
            <div className="btn-row">
              <Link className="btn btn-red" href={localePath(locale, '/book')}>
                {t.hero.ctaBook}
              </Link>
              <Link className="btn" href={localePath(locale, '/parts')}>
                {t.hero.ctaParts}
              </Link>
            </div>
            </div>
          </div>
          <div className="scene" aria-hidden="true">
            {/* PLACEHOLDER: car photo of unknown origin. Replace with Mila's own car before going public. */}
            <div className="car">
              <img className="body" src="/img/hero-car.webp" alt="" width={900} height={290} />
              <img className="wheel r" src="/img/hero-wheel-rear.webp" alt="" />
              <img className="wheel f" src="/img/hero-wheel-front.webp" alt="" />
            </div>
          </div>
        </section>

        <section>
          <div className="wrap">
            <h2>{t.services.title}</h2>
            <div className="grid">
              {services.map((s, i) => (
                <ServiceCard key={s.id} s={s} i={i} locale={locale} t={t} />
              ))}
            </div>
          </div>
        </section>

        <section style={{ background: '#0a0a0b' }}>
          <div className="wrap">
            <h2>{t.parts.title}</h2>
            <div className="grid">
              {parts.docs.slice(0, 6).map((p) => (
                <PartCard key={p.id} part={p} locale={locale} />
              ))}
            </div>
            <p style={{ marginTop: 24 }}>
              <Link className="btn" href={localePath(locale, '/parts')}>
                {t.hero.ctaParts}
              </Link>
            </p>
          </div>
        </section>
      </main>
    </>
  )
}
