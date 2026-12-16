import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { localePath, type Locale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { getService } from '@/lib/data/services'
import { Header } from '@/components/Header'
import { Crumbs } from '@/components/Crumbs'

type P = { params: Promise<{ locale: Locale; slug: string }> }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, slug } = await params
  const s = await getService(slug, locale)
  if (!s) return {}
  return { title: s.title, description: s.summary ?? undefined, alternates: { canonical: localePath(locale, `/services/${slug}`) } }
}

export default async function ServicePage({ params }: P) {
  const { locale, slug } = await params
  const t = getDictionary(locale)
  const s = await getService(slug, locale)
  if (!s) notFound()
  return (
    <div className="light">
      <Header locale={locale} t={t} path={`/services/${slug}`} />
      <Crumbs locale={locale} t={t} items={[{ label: t.nav.services, href: '/services' }, { label: s.title ?? slug }]} />
      <main id="main">
        <section>
          <div className="wrap detail">
            <div>
              <div className="kicker">{t.services.title}</div>
              <h1>{s.title}</h1>
              {s.summary && <p className="lead">{s.summary}</p>}
              {s.body && <RichText data={s.body} />}
            </div>
            <aside>
              <ul className="specs">
                <li>
                  <span>{t.services.from}</span>
                  <span>{s.priceFrom != null ? `$${s.priceFrom}` : t.services.quote}</span>
                </li>
                {s.durationMin != null && (
                  <li>
                    <span>⏱</span>
                    <span>
                      {s.durationMin} {t.services.minutes}
                    </span>
                  </li>
                )}
              </ul>
              {!!s.includes?.length && (
                <>
                  <h3>{t.services.includes}</h3>
                  <ul>
                    {s.includes.map((x) => (
                      <li key={x.id}>{x.item}</li>
                    ))}
                  </ul>
                </>
              )}
              <Link className="btn btn-red" href={`${localePath(locale, '/book')}?service=${s.id}`}>
                {t.nav.book}
              </Link>
            </aside>
          </div>
        </section>
      </main>
    </div>
  )
}
