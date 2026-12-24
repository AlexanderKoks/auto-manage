import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { localePath, type Locale } from '@/i18n/config'
import { formDict, getDictionary } from '@/i18n/dictionaries'
import { getPartsDict } from '@/i18n/parts'
import { getPartBySku, relatedParts } from '@/lib/data/parts'
import { getSettings, getContacts } from '@/lib/data/settings'
import { mediaUrl } from '@/lib/media'
import { env } from '@/lib/env'
import { stripLinks } from '@/lib/strip-links'
import type { Media } from '@/payload-types'
import { Header } from '@/components/Header'
import { Crumbs } from '@/components/Crumbs'
import { LeadForm } from '@/components/LeadForm'
import { Gallery } from '@/components/Gallery'
import { PartCard, partTag } from '@/components/PartCard'

type P = { params: Promise<{ locale: Locale; sku: string }> }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, sku } = await params
  const p = await getPartBySku(decodeURIComponent(sku), locale)
  if (!p) return {}
  return { title: p.title ?? p.sku, alternates: { canonical: localePath(locale, `/parts/${sku}`) } }
}

const yearsOf = (a?: number | null, b?: number | null) => (b && b !== a ? `${a ?? ''}–${b}` : `${a ?? ''}`)

export default async function PartPage({ params }: P) {
  const { locale, sku } = await params
  const c = await getContacts(locale)
  const t = getDictionary(locale)
  const d = getPartsDict(locale)
  const p = await getPartBySku(decodeURIComponent(sku), locale)
  if (!p) notFound()
  const [related, settings] = await Promise.all([relatedParts(locale, p.id, p.category), getSettings(locale)])
  const pickup = [settings.address?.street, settings.address?.city].filter(Boolean).join(', ')
  const photos = (p.photos ?? []).filter((m): m is Media => typeof m === 'object')
  const pics = photos.map((m) => ({ id: m.id, big: mediaUrl(m, 'hero') ?? '', thumb: mediaUrl(m, 'thumb') ?? '', alt: m.alt ?? p.title ?? '' }))
  const cat = p.category ? d.cats[p.category] : null
  const qty = p.quantity ?? 1
  const productLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.title,
    sku: p.sku,
    mpn: p.oemNumber || p.partslinkNumber || undefined,
    image: photos.map((m) => `${env.SITE_URL}${mediaUrl(m, 'card')}`),
    itemCondition: p.condition === 'New' ? 'https://schema.org/NewCondition' : 'https://schema.org/UsedCondition',
    offers: p.price != null ? { '@type': 'Offer', price: p.price, priceCurrency: 'USD', availability: 'https://schema.org/InStock' } : undefined,
  }
  const specs = ([
    [d.make, p.make],
    [d.model, p.model],
    [d.years, yearsOf(p.yearFrom, p.yearTo)],
    ...(p.position ? [[d.side, p.position] as [string, string]] : []),
    ...(p.oemNumber ? [[d.oem, p.oemNumber] as [string, string]] : []),
    ...(p.partslinkNumber ? [[d.partslink, p.partslinkNumber] as [string, string]] : []),
    [d.type, [p.partName, p.titleExtra].filter(Boolean).join(', ')],
    [d.condition, partTag(p, locale)],
  ] as [string, string | null | undefined][]).filter((r): r is [string, string] => !!r[1]) // a part without a known car has no make/years rows
  const fits = (p.fitments ?? []).map((f) => `${yearsOf(f.yearFrom, f.yearTo)} ${f.make} ${f.model}${stripLinks(f.notes ?? '') ? ` (${stripLinks(f.notes ?? '')})` : ''}`.trim())
  const crumbs = [{ label: t.nav.parts, href: '/parts' }, ...(cat ? [{ label: cat, href: `/parts?cat=${p.category}` }] : []), { label: p.title ?? p.sku }]

  return (
    <div className="light pg">
      <Header locale={locale} t={t} path={`/parts/${sku}`} />
      <Crumbs locale={locale} t={t} items={crumbs} />
      <main id="main">
        <section className="pd-top">
          <div className="wrap pd-hero">
            <Gallery pics={pics} slots={d.photoSlots} />
            <div className="pd-info">
              <div className="pd-tags">
                <span className="kicker">{partTag(p, locale)}</span>
                {qty > 0 && <span className="stock">{d.inStock(qty)}</span>}
              </div>
              <h1 className="part-title">{p.title}</h1>
              <p className="pd-ref">{[p.oemNumber && `OEM ${p.oemNumber}`, `SKU ${p.sku}`].filter(Boolean).join(' · ')}</p>
              <p className="price-lg">{p.price != null ? `$${p.price}` : '$[XX]'}</p>
              {p.description && <p className="pd-desc">{p.description}</p>}
              <div className="btn-row">
                <a className="btn btn-red" href="#ask">
                  {d.askThis}
                </a>
                {p.ebayUrl && (
                  <a className="btn btn-plain" href={p.ebayUrl} target="_blank" rel="noopener noreferrer">
                    {d.buyEbay} ↗
                  </a>
                )}
              </div>
              <p className="or-call">
                {d.orCall} {c.phone}
              </p>
              <ul className="specs">
                {pickup && (
                  <li>
                    <span>{d.pickup}</span>
                    <span>{pickup}</span>
                  </li>
                )}
                <li>
                  <span>{d.shipping}</span>
                  <span>{d.shippingVal}</span>
                </li>
                <li>
                  <span>{d.returns}</span>
                  <span>{d.returnsVal}</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        <section className="pd-fit">
          <div className="wrap pd-fit-grid">
            <div>
              <div className="kicker">{d.fitKicker}</div>
              <h2>{d.fitTitle}</h2>
              <dl className="spec-table">
                {specs.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
                {fits.length > 0 && (
                  <div>
                    <dt>{d.alsoFits}</dt>
                    <dd>
                      {fits.map((f) => (
                        <span key={f}>{f}</span>
                      ))}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
            <aside className="fit-box">
              <h3>{d.unsureTitle}</h3>
              <ol>
                <li>{p.oemNumber ? d.unsure1(p.oemNumber) : d.unsure1NoOem}</li>
                <li>{d.unsure2}</li>
              </ol>
              <a className="btn" href="#ask">
                {d.checkFit}
              </a>
            </aside>
          </div>
        </section>

        <section className="pd-ask" id="ask">
          <div className="wrap pd-ask-grid">
            <div>
              <div className="kicker">{d.askKicker}</div>
              <h2>{d.askTitle}</h2>
              <p>{d.askLead}</p>
              <div className="mini-part">
                {pics[0] ? <img src={pics[0].thumb} alt="" /> : <span className="ph" />}
                <div>
                  <b>{p.title}</b>
                  <span>{[p.oemNumber && `OEM ${p.oemNumber}`, p.price != null && `$${p.price}`].filter(Boolean).join(' · ')}</span>
                </div>
              </div>
            </div>
            <LeadForm locale={locale} partId={p.id} t={formDict(t)} extra={{ vin: d.vin, vinHint: d.vinHint, msgDefault: d.msgDefault }} />
          </div>
        </section>

        {related.length > 0 && (
          <section className="pd-related">
            <div className="wrap">
              <div className="sec-head">
                <h2>{cat ? d.more(cat) : d.moreAny}</h2>
                <Link className="more-link" href={localePath(locale, '/parts')}>
                  {d.allPartsLink} →
                </Link>
              </div>
              <div className="grid g4">
                {related.map((r) => (
                  <PartCard key={r.id} part={r} locale={locale} />
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productLd).replace(/</g, '\\u003c') }} />
    </div>
  )
}
