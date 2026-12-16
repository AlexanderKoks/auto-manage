import type { Metadata } from 'next'
import { localePath, type Locale } from '@/i18n/config'
import { formDict, getDictionary } from '@/i18n/dictionaries'
import { listServices } from '@/lib/data/services'
import { getSettings } from '@/lib/data/settings'
import { Header } from '@/components/Header'
import { Crumbs } from '@/components/Crumbs'
import { BookingForm } from '@/components/BookingForm'

type P = { params: Promise<{ locale: Locale }>; searchParams: Promise<{ service?: string }> }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params
  return { title: getDictionary(locale).book.title, alternates: { canonical: localePath(locale, '/book') } }
}

export default async function BookPage({ params, searchParams }: P) {
  const { locale } = await params
  const { service } = await searchParams
  const t = getDictionary(locale)
  const [services, settings] = await Promise.all([listServices(locale), getSettings(locale)])
  const slots = (settings.timeSlots ?? '').split(',').map((s) => s.trim()).filter(Boolean)
  return (
    <div className="light">
      <Header locale={locale} t={t} path="/book" />
      <Crumbs locale={locale} t={t} items={[{ label: t.nav.book }]} />
      <main id="main">
        <section>
          <div className="wrap">
            <h1>{t.book.title}</h1>
            <p className="mute">{t.book.lead}</p>
            <BookingForm
              locale={locale}
              t={formDict(t)}
              services={services.map((s) => ({ id: s.id, title: s.title }))}
              slots={slots}
              preselect={Number(service) || undefined}
            />
          </div>
        </section>
      </main>
    </div>
  )
}
