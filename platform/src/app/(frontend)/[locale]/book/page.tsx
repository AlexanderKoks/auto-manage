import type { Metadata } from 'next'
import { localePath, type Locale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { getBookDict } from '@/i18n/book'
import { listServices } from '@/lib/data/services'
import { getSettings, getContacts } from '@/lib/data/settings'
import { Header } from '@/components/Header'
import { Crumbs } from '@/components/Crumbs'
import { getCalendars } from '@/lib/data/requests'
import { BookingForm } from '@/components/BookingForm'

type P = { params: Promise<{ locale: Locale }>; searchParams: Promise<{ service?: string }> }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params
  return { title: getBookDict(locale).title, alternates: { canonical: localePath(locale, '/book') } }
}

export default async function BookPage({ params, searchParams }: P) {
  const { locale } = await params
  const c = await getContacts(locale)
  const { service } = await searchParams
  const t = getDictionary(locale)
  const d = getBookDict(locale)
  const [all, settings, calendars] = await Promise.all([listServices(locale), getSettings(locale), getCalendars()])
  const services = all.filter((s) => s.bookingMode !== 'off')
  const where = [settings.address?.street, settings.address?.city].filter(Boolean).join(', ')
  const pre = Number(service)
  return (
    <div className="light pg">
      <Header locale={locale} t={t} path="/book" />
      <Crumbs locale={locale} t={t} items={[{ label: t.nav.book }]} />
      <main id="main">
        <section className="bk-top">
          <div className="wrap">
            <div className="bk-intro">
              <div>
                <div className="kicker">{d.kicker}</div>
                <h1>{d.title}</h1>
                <p className="lead">{d.lead}</p>
              </div>
              <p className="bk-talk">
                {d.talk}
                <b>{c.phone}</b>
              </p>
            </div>
            <BookingForm
              locale={locale}
              services={services.map((s) => ({ id: s.id, title: s.title ?? '', price: s.priceFrom != null ? `${t.services.from} $${s.priceFrom}` : d.quote, inspection: s.bookingMode === 'inspection' }))}
              calendars={calendars}
              preselect={services.some((s) => s.id === pre) ? pre : undefined}
              phone={c.phone}
              where={where}
            />
          </div>
        </section>
      </main>
    </div>
  )
}
