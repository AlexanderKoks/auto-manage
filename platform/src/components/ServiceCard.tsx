import Link from 'next/link'
import { localePath, type Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries'
import type { Service } from '@/payload-types'

/** Time shown for a service: the editor's text, else the duration in minutes, else the fallback ("after inspection"). */
export const serviceTime = (s: Service, minutes: string, fallback: string) =>
  s.timeText || (s.durationMin != null ? `${s.durationMin} ${minutes}` : fallback)

export function ServiceCard({ s, i, locale, t, cta }: { s: Service; i: number; locale: Locale; t: Dictionary; cta?: string }) {
  return (
    <Link className="card svc-card" href={localePath(locale, `/services/${s.slug}`)}>
      <span className="num">{String(i + 1).padStart(2, '0')}</span>
      <h3>{s.title}</h3>
      {s.summary && <p className="mute">{s.summary}</p>}
      <div className="foot">
        <span className="price">{s.priceFrom != null ? `${t.services.from} $${s.priceFrom}` : t.services.quote}</span>
        {cta !== '' && <span className="go">{cta ?? t.services.more} +</span>}
      </div>
    </Link>
  )
}
