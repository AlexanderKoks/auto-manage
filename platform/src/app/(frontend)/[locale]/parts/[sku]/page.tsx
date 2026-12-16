import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { localePath, type Locale } from '@/i18n/config'
import { formDict, getDictionary } from '@/i18n/dictionaries'
import { getPartBySku } from '@/lib/data/parts'
import { mediaUrl } from '@/lib/media'
import { env } from '@/lib/env'
import type { Media } from '@/payload-types'
import { Header } from '@/components/Header'
import { Crumbs } from '@/components/Crumbs'
import { LeadForm } from '@/components/LeadForm'

type P = { params: Promise<{ locale: Locale; sku: string }> }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, sku } = await params
  const p = await getPartBySku(decodeURIComponent(sku), locale)
  if (!p) return {}
  return { title: p.title ?? p.sku, alternates: { canonical: localePath(locale, `/parts/${sku}`) } }
}

export default async function PartPage({ params }: P) {
  const { locale, sku } = await params
  const t = getDictionary(locale)
  const p = await getPartBySku(decodeURIComponent(sku), locale)
  if (!p) notFound()
  const photos = (p.photos ?? []).filter((m): m is Media => typeof m === 'object')
  const years = p.yearTo && p.yearTo !== p.yearFrom ? `${p.yearFrom}–${p.yearTo}` : `${p.yearFrom}`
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
  return (
    <div className="light">
      <Header locale={locale} t={t} path={`/parts/${sku}`} />
      <Crumbs locale={locale} t={t} items={[{ label: t.nav.parts, href: '/parts' }, { label: p.sku }]} />
      <main id="main">
        <section>
          <div className="wrap detail">
            <div className="gallery">
              {photos.map((m, i) => (
                <img key={m.id} src={mediaUrl(m, i === 0 ? 'hero' : 'thumb') ?? ''} alt={m.alt ?? p.title ?? ''} loading={i === 0 ? 'eager' : 'lazy'} />
              ))}
            </div>
            <div>
              <div className="kicker">{p.sku}</div>
              <h1 className="part-title">{p.title}</h1>
              <p className="price-lg">{p.price != null ? `$${p.price}` : ''}</p>
              <ul className="specs">
                <li>
                  <span>{t.parts.condition}</span>
                  <span>{p.condition}</span>
                </li>
                <li>
                  <span>{t.parts.fits}</span>
                  <span>
                    {years} {p.make} {p.model}
                  </span>
                </li>
                {(p.fitments ?? []).map((f) => (
                  <li key={f.id}>
                    <span />
                    <span>
                      {[f.yearFrom, f.yearTo].filter(Boolean).join('–')} {f.make} {f.model} {f.notes ? `(${f.notes})` : ''}
                    </span>
                  </li>
                ))}
                {p.oemNumber && (
                  <li>
                    <span>{t.parts.oem}</span>
                    <span>{p.oemNumber}</span>
                  </li>
                )}
                {p.partslinkNumber && (
                  <li>
                    <span>{t.parts.partslink}</span>
                    <span>{p.partslinkNumber}</span>
                  </li>
                )}
              </ul>
              {p.description && <p>{p.description}</p>}
              <div className="btn-row" style={{ marginBottom: 32 }}>
                {p.ebayUrl && (
                  <a className="btn btn-red" href={p.ebayUrl} target="_blank" rel="noopener noreferrer">
                    {t.parts.buyEbay}
                  </a>
                )}
              </div>
              <h2 className="h-sm">{t.parts.ask}</h2>
              <LeadForm locale={locale} partId={p.id} t={formDict(t)} />
            </div>
          </div>
        </section>
      </main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productLd).replace(/</g, '\\u003c') }} />
    </div>
  )
}
