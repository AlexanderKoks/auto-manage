import Link from 'next/link'
import { localePath, type Locale } from '@/i18n/config'
import { getPartsDict } from '@/i18n/parts'
import type { Part, Media } from '@/payload-types'
import { mediaUrl } from '@/lib/media'

/** "Used · Grade A" style tag. */
export const partTag = (part: Part, locale: Locale) => {
  const d = getPartsDict(locale)
  const cond = part.condition ? (d.conds[part.condition] ?? part.condition) : ''
  return [cond, part.grade ? `${d.grade} ${part.grade}` : ''].filter(Boolean).join(' · ')
}

/**
 * Part tile. With `actions` (catalog) it shows the OEM line and eBay / Ask buttons, and only the
 * photo and title are links; without (home) the whole tile is one link.
 */
export function PartCard({ part, locale, actions }: { part: Part; locale: Locale; actions?: boolean }) {
  const d = getPartsDict(locale)
  const photo = (part.photos?.[0] ?? null) as Media | number | null
  const src = mediaUrl(photo, 'card')
  const href = localePath(locale, `/parts/${encodeURIComponent(part.sku)}`)
  const price = part.price != null ? `$${part.price}` : '$[XX]'
  const img = src ? (
    <img src={src} alt={(photo as Media)?.alt ?? part.title ?? ''} loading="lazy" width={800} height={600} />
  ) : (
    <div className="ph" />
  )
  if (!actions)
    return (
      <Link className="card part-card" href={href}>
        {img}
        <div className="in">
          <span className="tag">{partTag(part, locale)}</span>
          <h3>{part.title}</h3>
          <div className="price">{part.price != null ? price : ''}</div>
        </div>
      </Link>
    )
  const meta = [part.oemNumber ? `OEM ${part.oemNumber}` : part.partslinkNumber ? `Partslink ${part.partslinkNumber}` : '', part.category ? d.cats[part.category] : '']
    .filter(Boolean)
    .join(' · ')
  return (
    <article className="pcard">
      <Link className="pimg" href={href} tabIndex={-1} aria-hidden="true">
        {img}
      </Link>
      <span className="tag">{partTag(part, locale)}</span>
      <h3>
        <Link href={href}>{part.title}</Link>
      </h3>
      {meta && <p className="meta">{meta}</p>}
      <div className="pfoot">
        <span className="price">{price}</span>
        <span className="acts">
          {part.ebayUrl && (
            <a className="mini ghost" href={part.ebayUrl} target="_blank" rel="noopener noreferrer">
              {d.ebay} ↗
            </a>
          )}
          <Link className="mini" href={`${href}#ask`}>
            {d.ask}
          </Link>
        </span>
      </div>
    </article>
  )
}
