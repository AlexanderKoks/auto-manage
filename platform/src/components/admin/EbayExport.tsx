'use client'

import { useEffect, useState } from 'react'

type Summary = { found: number; exported: number; skipped: { sku: string; reasons: string[] }[] }

/** Above the parts list: download Ready parts as an eBay Seller Hub drafts file, with what will be left out and why. */
export function EbayExport() {
  const [summary, setSummary] = useState<Summary | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    fetch('/api/parts/ebay-drafts?format=json', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(setSummary)
      .catch(() => setError(true))
  }, [])

  if (error) return null // e.g. a role without access: show nothing
  return (
    <div style={{ border: '1px solid var(--theme-elevation-150)', padding: '12px 16px', marginBottom: 16 }}>
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
        <strong>eBay drafts</strong>
        <span>
          {summary
            ? `${summary.exported} Ready part(s) without an eBay link go into the file${summary.skipped.length ? `, ${summary.skipped.length} left out` : ''}.`
            : 'Checking…'}
        </span>
        <a className="btn btn--style-secondary btn--size-small" href="/api/parts/ebay-drafts" download style={{ margin: 0 }}>
          Download CSV for Seller Hub
        </a>
      </div>
      {summary && summary.skipped.length > 0 && (
        <ul style={{ margin: '8px 0 0', paddingLeft: 18 }}>
          {summary.skipped.map((s) => (
            <li key={s.sku}>
              {s.sku}: {s.reasons.join(', ')}
            </li>
          ))}
        </ul>
      )}
      <p style={{ margin: '8px 0 0', opacity: 0.75 }}>
        Upload it in eBay Seller Hub → Reports → Uploads → Upload template. The parts arrive in Drafts: check the category,
        item specifics and compatibility there, then publish. Paste the eBay link into the part afterwards.
      </p>
    </div>
  )
}
