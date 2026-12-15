import Link from 'next/link'
import { localePath, type Locale } from '@/i18n/config'
import type { Part, Media } from '@/payload-types'
import { mediaUrl } from '@/lib/media'

export function PartCard({ part, locale }: { part: Part; locale: Locale }) {
  const photo = (part.photos?.[0] ?? null) as Media | number | null
  const src = mediaUrl(photo, 'card')
  return (
    <Link className="card part-card" href={localePath(locale, `/parts/${encodeURIComponent(part.sku)}`)}>
      {src ? (
        <img src={src} alt={(photo as Media)?.alt ?? part.title ?? ''} loading="lazy" width={800} height={600} />
      ) : (
        <div style={{ aspectRatio: '4/3', background: '#0d0d0e' }} />
      )}
      <div className="in">
        <span className="tag">{part.condition}</span>
        <h3>{part.title}</h3>
        <div className="price">{part.price != null ? `$${part.price}` : ''}</div>
      </div>
    </Link>
  )
}
