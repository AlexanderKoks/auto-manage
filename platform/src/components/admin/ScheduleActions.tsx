'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from '@payloadcms/ui'

const btn: React.CSSProperties = { font: 'inherit', fontSize: 13, padding: '8px 12px', cursor: 'pointer', color: 'inherit', background: 'var(--theme-elevation-50)', border: '1px solid var(--theme-elevation-200)' }

/** Sends one change through the normal API, so roles and booking limits apply as everywhere else. */
function useSend() {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const send = async (url: string, method: string, body?: object) => {
    setBusy(true)
    try {
      const r = await fetch(url, { method, credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) })
      if (!r.ok) {
        const e = (await r.json().catch(() => null))?.errors?.[0]
        toast.error(e?.data?.errors?.[0]?.message ?? e?.message ?? 'Not saved, try again')
      } else router.refresh()
    } catch {
      toast.error('No connection, not saved')
    } finally {
      setBusy(false)
    }
  }
  return { busy, send }
}

const NEXT: Record<string, [label: string, status: string][]> = {
  New: [['Confirm', 'Confirmed'], ['Cancel', 'Cancelled']],
  Confirmed: [['Done', 'Done'], ['No-show', 'No-show'], ['Cancel', 'Cancelled']],
}

export function StatusButtons({ id, status }: { id: number; status: string }) {
  const { busy, send } = useSend()
  return (
    <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
      {(NEXT[status] ?? []).map(([label, to]) => (
        <button key={to} type="button" style={btn} disabled={busy} onClick={() => send(`/api/bookings/${id}`, 'PATCH', { status: to })}>
          {label}
        </button>
      ))}
    </span>
  )
}

export function CloseDay({ day }: { day: string }) {
  const { busy, send } = useSend()
  return (
    <button type="button" style={btn} disabled={busy} onClick={() => send('/api/booking-exceptions', 'POST', { from: `${day}T12:00:00.000Z`, maxCars: 0, note: 'Closed from the schedule' })}>
      Close day
    </button>
  )
}
