'use client'

import { useSearchParams } from 'next/navigation'

// API routes that redirect to eBay: a full page load, not client navigation.
// eslint-disable-next-line @next/next/no-location-assign-relative-destination -- API route, not a page
const go = (env: 'production' | 'sandbox') => () => window.location.assign(`/api/ebay/connect?env=${env}`)

/** Above the eBay accounts list: connect buttons and the result of the last connection. */
export function EbayConnect() {
  const message = useSearchParams().get('ebay') ?? ''

  return (
    <div style={{ border: '1px solid var(--theme-elevation-150)', padding: 16, marginBottom: 24 }}>
      <strong>Connect an eBay seller account</strong>
      <p style={{ margin: '8px 0' }}>
        Opens eBay. Sign in as the seller (for Mila: the shop&apos;s eBay account) and press Agree. The site then may
        create and update listings and read orders for that account. Connecting again renews the access.
      </p>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn--style-primary btn--size-small" onClick={go('production')}>
          Connect eBay account
        </button>
        <button type="button" className="btn btn--style-secondary btn--size-small" onClick={go('sandbox')}>
          Connect Sandbox (test) account
        </button>
      </div>
      {message && <p style={{ marginTop: 12 }}>{message}</p>}
    </div>
  )
}
