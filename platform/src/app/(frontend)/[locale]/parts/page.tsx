import type { Metadata } from 'next'
import Link from 'next/link'
import { localePath, type Locale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { getPartFacets, searchParts } from '@/lib/data/parts'
import { Header } from '@/components/Header'
import { Crumbs } from '@/components/Crumbs'
import { PartCard } from '@/components/PartCard'

type P = {
  params: Promise<{ locale: Locale }>
  searchParams: Promise<{ q?: string; make?: string; model?: string; year?: string; page?: string }>
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params
  return { title: getDictionary(locale).parts.title, alternates: { canonical: localePath(locale, '/parts') } }
}

const clean = (v?: string) => (v ? v.slice(0, 80).trim() || undefined : undefined)

export default async function PartsPage({ params, searchParams }: P) {
  const { locale } = await params
  const sp = await searchParams
  const t = getDictionary(locale)
  const year = Number(sp.year)
  const filters = {
    q: clean(sp.q),
    make: clean(sp.make),
    model: clean(sp.model),
    year: Number.isInteger(year) && year > 1950 && year < 2100 ? year : undefined,
    page: Math.max(1, Number(sp.page) || 1),
  }
  const [res, facets] = await Promise.all([searchParts(locale, filters), getPartFacets()])
  const models = facets.find((f) => f.make === filters.make)?.models ?? facets.flatMap((f) => f.models)

  return (
    <div className="light">
      <Header locale={locale} t={t} path="/parts" />
      <Crumbs locale={locale} t={t} items={[{ label: t.nav.parts }]} />
      <main id="main">
        <section>
          <div className="wrap">
            <h1>{t.parts.title}</h1>
            <form className="filters" method="get" role="search">
              <input name="q" defaultValue={filters.q} placeholder={t.parts.search} aria-label={t.parts.search} />
              <select name="make" defaultValue={filters.make ?? ''} aria-label={t.parts.make}>
                <option value="">
                  {t.parts.make}: {t.parts.any}
                </option>
                {facets.map((f) => (
                  <option key={f.make}>{f.make}</option>
                ))}
              </select>
              <select name="model" defaultValue={filters.model ?? ''} aria-label={t.parts.model}>
                <option value="">
                  {t.parts.model}: {t.parts.any}
                </option>
                {models.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
              <input name="year" type="number" inputMode="numeric" defaultValue={filters.year} placeholder={t.parts.year} aria-label={t.parts.year} />
              <button className="btn btn-red" type="submit">
                {t.parts.filter}
              </button>
              <Link className="btn" href={localePath(locale, '/parts')}>
                {t.parts.reset}
              </Link>
            </form>
            <p className="mute">{t.parts.count(res.totalDocs)}</p>
            {res.docs.length ? (
              <div className="grid">
                {res.docs.map((p) => (
                  <PartCard key={p.id} part={p} locale={locale} />
                ))}
              </div>
            ) : (
              <p>{t.parts.empty}</p>
            )}
            {res.totalPages > 1 && (
              <nav className="btn-row" style={{ marginTop: 24 }} aria-label="Pages">
                {Array.from({ length: res.totalPages }, (_, i) => i + 1).map((n) => {
                  const q = new URLSearchParams({ ...(sp as Record<string, string>), page: String(n) })
                  return (
                    <Link key={n} className={n === res.page ? 'btn btn-red' : 'btn'} href={`?${q}`}>
                      {n}
                    </Link>
                  )
                })}
              </nav>
            )}
          </div>
        </section>
      </main>
    </div>
  )
}
