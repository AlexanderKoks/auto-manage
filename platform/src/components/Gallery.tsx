'use client'

import { useState } from 'react'

type Pic = { id: number | string; big: string; thumb: string; alt: string }

/** Part photos: one large image and a row of thumbnails that switch it. Empty thumbnail slots show what photos to add. */
export function Gallery({ pics, slots }: { pics: Pic[]; slots: string[] }) {
  const [cur, setCur] = useState(0)
  const main = pics[cur]
  return (
    <div className="gal">
      <div className="gal-main">{main ? <img src={main.big} alt={main.alt} /> : <div className="ph" />}</div>
      <div className="gal-thumbs">
        {pics.slice(0, 8).map((p, i) => (
          <button key={p.id} type="button" onClick={() => setCur(i)} aria-current={i === cur} aria-label={p.alt}>
            <img src={p.thumb} alt="" loading="lazy" />
          </button>
        ))}
        {slots.slice(pics.length, 4).map((s) => (
          <span key={s} className="slot">
            {s}
          </span>
        ))}
      </div>
    </div>
  )
}
