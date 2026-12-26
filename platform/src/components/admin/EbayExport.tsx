'use client'

import { useEffect, useState } from 'react'
import { addDays, shopTime } from '@/lib/booking/time'

type Summary = { found: number; exported: number; skipped: { sku: string; reasons: string[] }[] }

const defaultStart = () => `${addDays(shopTime(new Date()).day, 7)}T12:00`

/** Above the parts list: download Ready parts as an eBay file of scheduled listings, with what is left out and why. */
export function EbayExport() {
  const [start, setStart] = useState(defaultStart)
  const [summary, setSummary] = useState<Summary | null>(null)
  const [error, setError] = useState('')
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    if (!start) return
    const abort = new AbortController()
    fetch(`/api/parts/ebay-listings?format=json&start=${encodeURIComponent(start)}`, { credentials: 'include', signal: abort.signal })
      .then(async (r) => {
        if (r.status === 401 || r.status === 403) return setHidden(true) // a role without access: show nothing
        const body = await r.json()
        setSummary(r.ok ? body : null)
        setError(r.ok ? '' : (body.error ?? 'Could not prepare the file.'))
      })
      .catch(() => {
        if (abort.signal.aborted) return
        setSummary(null)
        setError('Could not prepare the file. Reload the page and try again.')
      })
    return () => abort.abort()
  }, [start])

  if (hidden) return null
  return (
    <div style={{ border: '1px solid var(--theme-elevation-150)', padding: '12px 16px', marginBottom: 16 }}>
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
        <strong>eBay listings</strong>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          Go live (Dallas time)
          <input
            type="datetime-local"
            suppressHydrationWarning // around midnight the server may give another default day
            value={start}
            onChange={(e) => setStart(e.target.value)}
            style={{ padding: '4px 8px', background: 'var(--theme-input-bg)', color: 'inherit', border: '1px solid var(--theme-elevation-150)' }}
          />
        </label>
        {summary && summary.exported > 0 && (
          <a
            className="btn btn--style-secondary btn--size-small"
            href={`/api/parts/ebay-listings?start=${encodeURIComponent(start)}`}
            download
            style={{ margin: 0 }}
          >
            Download CSV for Seller Hub
          </a>
        )}
        <span role="status">
          {error ||
            (summary
              ? `${summary.exported} Ready part(s) not on eBay yet go into the file${summary.skipped.length ? `, ${summary.skipped.length} left out` : ''}.`
              : 'Checking…')}
        </span>
      </div>
      {summary && summary.skipped.length > 0 && (
        <details style={{ marginTop: 8 }}>
          <summary style={{ cursor: 'pointer' }}>Why {summary.skipped.length} part(s) are left out</summary>
          <ul style={{ margin: '8px 0 0', paddingLeft: 18 }}>
            {summary.skipped.map((s) => (
              <li key={s.sku}>
                {s.sku}: {s.reasons.join(', ')}
              </li>
            ))}
          </ul>
        </details>
      )}
      <p style={{ margin: '8px 0 0', opacity: 0.75 }}>
        Upload it in eBay Seller Hub → Reports → Uploads. The listings wait in Scheduled and go live by themselves at this time:
        check them there first. Then select the uploaded parts below → Edit → tick &quot;Already uploaded to eBay&quot;, or the next
        file will create duplicates.
      </p>
    </div>
  )
}
