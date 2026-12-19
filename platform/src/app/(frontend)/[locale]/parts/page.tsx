import type { Metadata } from 'next'
import Link from 'next/link'
import { localePath, type Locale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { getPartsDict } from '@/i18n/parts'
import { getPartFacets, searchParts, type PartSort } from '@/lib/data/parts'
import { PART_CATEGORIES } from '@/collections/Parts'
import { Header } from '@/components/Header'
import { Crumbs } from '@/components/Crumbs'
import { PartCard } from '@/components/PartCard'
import { AutoSubmit } from '@/components/AutoSubmit'

type SP = { q?: string; make?: string; model?: string; year?: string; cat?: string; cond?: string | string[]; min?: string; max?: string; sort?: string; page?: string }
type P = { params: Promise<{ locale: Locale }>; searchParams: Promise<SP> }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params
  return { title: getDictionary(locale).parts.title, alternates: { canonical: localePath(locale, '/parts') } }
}

const clean = (v?: string) => (v ? v.slice(0, 80).trim() || undefined : undefined)
const money = (v?: string) => {
  const n = Number(v)
  return v && Number.isFinite(n) && n >= 0 ? Math.round(n) : undefined
}
const CONDITIONS = ['New', 'Used', 'Remanufactured', 'For parts']
const SORTS: PartSort[] = ['new', 'price', '-price']
const THIS_YEAR = new Date().getFullYear() + 1

export default async function PartsPage({ params, searchParams }: P) {
  const { locale } = await params
  const sp = await searchParams
  const t = getDictionary(locale)
  const d = getPartsDict(locale)
  const year = Number(sp.year)
  const conds = (Array.isArray(sp.cond) ? sp.cond : sp.cond ? [sp.cond] : []).filter((c) => CONDITIONS.includes(c))
  const filters = {
    q: clean(sp.q),
    make: clean(sp.make),
    model: clean(sp.model),
    year: Number.isInteger(year) && year > 1950 && year < 2100 ? year : undefined,
    category: PART_CATEGORIES.includes(sp.cat as never) ? sp.cat : undefined,
    conditions: conds,
    priceMin: money(sp.min),
    priceMax: money(sp.max),
    sort: SORTS.includes(sp.sort as PartSort) ? (sp.sort as PartSort) : 'new',
    page: Math.max(1, Number(sp.page) || 1),
  }
  const [res, facets] = await Promise.all([searchParts(locale, filters), getPartFacets()])
  const models = facets.makes.find((f) => f.make === filters.make)?.models ?? facets.makes.flatMap((f) => f.models)
  const base = localePath(locale, '/parts')

  /** Current query without some keys (for "remove filter" chips) or with a new page. */
  const qs = (drop: string[] = [], extra?: Record<string, string>) => {
    const q = new URLSearchParams()
    for (const [k, v] of Object.entries(sp)) {
      if (drop.includes(k) || k === 'page' || v == null || v === '') continue
      for (const one of Array.isArray(v) ? v : [v]) q.append(k, one)
    }
    for (const [k, v] of Object.entries(extra ?? {})) q.set(k, v)
    const s = q.toString()
    return s ? `${base}?${s}` : base
  }
  const chips = [
    filters.q && { k: 'q', label: `“${filters.q}”` },
    filters.make && { k: 'make', label: filters.make },
    filters.model && { k: 'model', label: filters.model },
    filters.year && { k: 'year', label: String(filters.year) },
    filters.category && { k: 'cat', label: d.cats[filters.category as keyof typeof d.cats] },
    conds.length > 0 && { k: 'cond', label: conds.map((c) => d.conds[c] ?? c).join(', ') },
    (filters.priceMin != null || filters.priceMax != null) && { k: 'min', label: `$${filters.priceMin ?? 0}–${filters.priceMax ?? '…'}` },
  ].filter(Boolean) as { k: string; label: string }[]

  return (
    <div className="light pg">
      <Header locale={locale} t={t} path="/parts" />
      <Crumbs locale={locale} t={t} items={[{ label: t.nav.parts }]} />
      <main id="main">
        <section className="cat-top">
          <div className="wrap">
            <div className="cat-intro">
              <div>
                <div className="kicker">{d.kicker}</div>
                <h1>{t.parts.title}</h1>
                <p className="lead">{d.lead}</p>
              </div>
              <span className="more-link">{d.ebayStore} ↗</span>
            </div>
            <form method="get" action={base} role="search">
              <AutoSubmit />
              <div className="searchbar">
                <label>
                  <span>{d.search}</span>
                  <input name="q" defaultValue={filters.q} placeholder={d.searchPh} />
                </label>
                <label>
                  <span>{t.parts.make}</span>
                  <select name="make" defaultValue={filters.make ?? ''}>
                    <option value="">{d.anyMake}</option>
                    {facets.makes.map((f) => (
                      <option key={f.make}>{f.make}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>{t.parts.model}</span>
                  <select name="model" defaultValue={filters.model ?? ''}>
                    <option value="">{d.anyModel}</option>
                    {models.map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>{t.parts.year}</span>
                  <select name="year" defaultValue={filters.year ?? ''}>
                    <option value="">{d.anyYear}</option>
                    {Array.from({ length: THIS_YEAR - 1989 }, (_, i) => THIS_YEAR - i).map((y) => (
                      <option key={y}>{y}</option>
                    ))}
                  </select>
                </label>
                <button className="btn btn-red" type="submit">
                  {d.find}
                </button>
              </div>

              <div className="cat-grid">
                {/* on phones the filters fold behind this toggle (CSS only) */}
                <input type="checkbox" id="ftog" className="ftog" hidden />
                <label htmlFor="ftog" className="ftog-btn">
                  {d.filters}
                  {chips.length > 0 && <em>{chips.length}</em>}
                </label>
                <aside className="side-filters">
                  <fieldset>
                    <legend>{d.category}</legend>
                    <label className="opt">
                      <input type="radio" name="cat" value="" defaultChecked={!filters.category} />
                      <span>{d.allParts}</span>
                      <em>{facets.total}</em>
                    </label>
                    {PART_CATEGORIES.filter((c) => facets.categories.get(c)).map((c) => (
                      <label className="opt" key={c}>
                        <input type="radio" name="cat" value={c} defaultChecked={filters.category === c} />
                        <span>{d.cats[c]}</span>
                        <em>{facets.categories.get(c)}</em>
                      </label>
                    ))}
                  </fieldset>
                  {facets.conditions.size > 1 && (
                    <fieldset>
                      <legend>{d.condition}</legend>
                      {CONDITIONS.filter((c) => facets.conditions.get(c)).map((c) => (
                        <label className="opt box" key={c}>
                          <input type="checkbox" name="cond" value={c} defaultChecked={conds.includes(c)} />
                          <span>{d.conds[c] ?? c}</span>
                          <em>{facets.conditions.get(c)}</em>
                        </label>
                      ))}
                    </fieldset>
                  )}
                  <fieldset>
                    <legend>{d.price}</legend>
                    <div className="range">
                      <input name="min" type="number" min={0} inputMode="numeric" placeholder={d.min} defaultValue={filters.priceMin} aria-label={d.min} />
                      <input name="max" type="number" min={0} inputMode="numeric" placeholder={d.max} defaultValue={filters.priceMax} aria-label={d.max} />
                      <button type="submit" className="mini">
                        {d.apply}
                      </button>
                    </div>
                  </fieldset>
                  <Link className="more-link" href={base}>
                    {d.reset}
                  </Link>
                </aside>

                <div>
                  <div className="res-head">
                    <p>
                      {d.of(res.totalDocs, facets.total)}
                      {chips.map((c) => (
                        <Link key={c.k} className="chip" href={qs(c.k === 'min' ? ['min', 'max'] : [c.k])}>
                          {c.label} <b aria-hidden="true">×</b>
                        </Link>
                      ))}
                    </p>
                    <label className="sort">
                      <span>{d.sortBy}</span>
                      <select name="sort" defaultValue={filters.sort}>
                        {SORTS.map((s) => (
                          <option key={s} value={s}>
                            {d.sorts[s]}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  {res.docs.length ? (
                    <div className="pgrid">
                      {res.docs.map((p) => (
                        <PartCard key={p.id} part={p} locale={locale} actions />
                      ))}
                    </div>
                  ) : (
                    <p className="empty">{d.empty}</p>
                  )}
                  {res.totalPages > 1 && (
                    <nav className="pager" aria-label="Pages">
                      {res.hasPrevPage && <Link href={qs([], { page: String(res.page! - 1) })}>← {d.prev}</Link>}
                      {Array.from({ length: res.totalPages }, (_, i) => i + 1).map((n) => (
                        <Link key={n} href={qs([], { page: String(n) })} aria-current={n === res.page ? 'page' : undefined}>
                          {n}
                        </Link>
                      ))}
                      {res.hasNextPage && <Link href={qs([], { page: String(res.page! + 1) })}>{d.next} →</Link>}
                    </nav>
                  )}
                </div>
              </div>
            </form>
          </div>
        </section>
        <section className="dark-band">
          <div className="wrap">
            <div>
              <h2>{d.cantFindTitle}</h2>
              <p>{d.cantFindLead}</p>
            </div>
            <Link className="btn" href={localePath(locale, '/#visit')}>
              {d.askPart}
            </Link>
          </div>
        </section>
      </main>
    </div>
  )
}
