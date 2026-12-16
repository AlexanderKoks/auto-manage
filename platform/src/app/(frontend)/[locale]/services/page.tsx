import type { Metadata } from 'next'
import { localePath, type Locale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { listServices } from '@/lib/data/services'
import { Header } from '@/components/Header'
import { Crumbs } from '@/components/Crumbs'
import { ServiceCard } from '@/components/ServiceCard'

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params
  return { title: getDictionary(locale).services.title, alternates: { canonical: localePath(locale, '/services') } }
}

export default async function ServicesPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params
  const t = getDictionary(locale)
  const services = await listServices(locale)
  return (
    <div className="light">
      <Header locale={locale} t={t} path="/services" />
      <Crumbs locale={locale} t={t} items={[{ label: t.nav.services }]} />
      <main id="main">
        <section>
          <div className="wrap">
            <h1>{t.services.title}</h1>
            <div className="grid">
              {services.map((s, i) => (
                <ServiceCard key={s.id} s={s} i={i} locale={locale} t={t} />
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
