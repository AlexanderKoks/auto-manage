'use client'

import { useState } from 'react'

/**
 * Google map of the shop, loaded only after a click: no third-party requests or cookies until the
 * visitor asks for the map, and a faster home page. Uses the free keyless embed URL.
 */
export function MapEmbed({ query, label, cta }: { query: string; label: string; cta: string }) {
  const [on, setOn] = useState(false)
  if (on)
    return (
      <div className="map-box">
        <iframe title={label} src={`https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
      </div>
    )
  return (
    <button type="button" className="map-box map-off" onClick={() => setOn(true)} aria-label={`${cta}: ${label}`}>
      <span className="pin" aria-hidden="true" />
      <b>{label}</b>
      <span className="go">{cta} +</span>
    </button>
  )
}
