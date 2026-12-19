import type { Metadata } from 'next'
import { localePath, type Locale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { getBookDict } from '@/i18n/book'
import { listServices } from '@/lib/data/services'
import { getSettings, getContacts } from '@/lib/data/settings'
import { Header } from '@/components/Header'
import { Crumbs } from '@/components/Crumbs'
import { BookingForm, type BookDay } from '@/components/BookingForm'

type P = { params: Promise<{ locale: Locale }>; searchParams: Promise<{ service?: string }> }

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params
  return { title: getBookDict(locale).title, alternates: { canonical: localePath(locale, '/book') } }
}

const TZ = 'America/Chicago'
const DEMO_SLOTS = ['08:00', '09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00']

/** The next seven days the shop is open, in Dallas time. Sundays are closed until the owner confirms the hours. */
function openDays(locale: Locale, count = 7): BookDay[] {
  const tag = locale === 'en' ? 'en-US' : locale
  const today = new Date(new Date().toLocaleString('en-US', { timeZone: TZ }))
  const out: BookDay[] = []
  for (let i = 0; out.length < count && i < 21; i++) {
    const dt = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i)
    if (dt.getDay() === 0) continue
    const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
    out.push({
      iso,
      dow: dt.toLocaleDateString(tag, { weekday: 'short' }).replace('.', ''),
      date: dt.toLocaleDateString(tag, { day: 'numeric', month: 'short' }).replace('.', ''),
    })
  }
  return out
}

export default async function BookPage({ params, searchParams }: P) {
  const { locale } = await params
  const c = await getContacts(locale)
  const { service } = await searchParams
  const t = getDictionary(locale)
  const d = getBookDict(locale)
  const [services, settings] = await Promise.all([listServices(locale), getSettings(locale)])
  const set = (settings.timeSlots ?? '').split(',').map((s) => s.trim()).filter(Boolean)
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
              services={services.map((s) => ({ id: s.id, title: s.title ?? '', price: s.priceFrom != null ? `${t.services.from} $${s.priceFrom}` : d.quote }))}
              days={openDays(locale)}
              slots={set.length ? set : DEMO_SLOTS}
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
