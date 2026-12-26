'use client'

import type { DefaultCellComponentProps } from 'payload'
import { useField } from '@payloadcms/ui'
import type { EbayListState } from '@/lib/ebay'

type State = { state: EbayListState; url?: string; reasons?: string[] }

const LOOK: Record<EbayListState, { label: string; color: string }> = {
  'on-ebay': { label: 'On eBay', color: '#1a7f37' },
  uploaded: { label: 'Uploaded, waiting', color: '#9a6700' },
  'next-file': { label: 'Goes in next file', color: '#0969da' },
  'not-ready': { label: 'Not ready', color: '#cf222e' },
  off: { label: '—', color: 'var(--theme-elevation-500)' },
}

const parse = (v: unknown): State | null => {
  try {
    return typeof v === 'string' && v ? (JSON.parse(v) as State) : null
  } catch {
    return null
  }
}

function Badge({ value, full }: { value: unknown; full?: boolean }) {
  const s = parse(value)
  if (!s) return null
  const look = LOOK[s.state]
  const why = s.reasons?.join(', ')
  return (
    <span title={why} style={{ display: 'inline-flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
      <span style={{ width: 8, height: 8, borderRadius: '50%', background: look.color, flex: 'none' }} />
      <span style={{ color: look.color, fontWeight: 600, whiteSpace: 'nowrap' }}>{look.label}</span>
      {s.url && (
        <a href={s.url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
          open ↗
        </a>
      )}
      {why && <span style={{ opacity: 0.75, fontWeight: 400 }}>{full ? why : `(${s.reasons!.length})`}</span>}
    </span>
  )
}

/** List column "eBay": where the part stands with eBay; hover "Not ready" for the reasons. */
export function EbayStateCell({ cellData }: DefaultCellComponentProps) {
  return <Badge value={cellData} />
}

/** Same in the part's sidebar, with the reasons written out. */
export function EbayStateField({ path }: { path: string }) {
  const { value } = useField<string>({ path })
  return (
    <div style={{ marginBottom: 'var(--base)' }}>
      <div className="field-label">eBay</div>
      <Badge value={value} full />
    </div>
  )
}

const STATUS_COLORS: Record<string, string> = {
  Draft: 'var(--theme-elevation-500)',
  Ready: '#0969da',
  Listed: '#1a7f37',
  Sold: '#8250df',
  Shipped: '#57606a',
}

/** List column "Status" as a colored label: Draft is hidden from the site, Ready and Listed are on it. */
export function PartStatusCell({ cellData }: DefaultCellComponentProps) {
  const v = String(cellData ?? '')
  if (!v) return null
  const color = STATUS_COLORS[v] ?? 'inherit'
  return (
    <span style={{ display: 'inline-block', border: `1px solid ${color}`, color, padding: '1px 8px', fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap' }}>{v}</span>
  )
}

type Media = { id?: number | string; url?: string | null; thumbnailURL?: string | null; alt?: string | null }

/** List column "Photos": the first photo small, and how many there are (instead of every file name). */
export function PhotoCell({ cellData }: DefaultCellComponentProps) {
  const photos = (Array.isArray(cellData) ? cellData : []) as (Media | number | string)[]
  if (!photos.length) return <span style={{ color: '#cf222e' }}>no photos</span>
  const first = photos[0]
  const src = typeof first === 'object' ? first.thumbnailURL || first.url : null
  return (
    <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center', whiteSpace: 'nowrap' }}>
      {src ? (
        <img src={src} alt={(typeof first === 'object' && first.alt) || ''} width={56} height={42} style={{ objectFit: 'cover', display: 'block' }} />
      ) : (
        <span style={{ width: 56, height: 42, background: 'var(--theme-elevation-100)', display: 'block' }} />
      )}
      <span style={{ opacity: 0.75 }}>{photos.length}</span>
    </span>
  )
}

/** List column "Price" as $110.00; empty = red "no price". */
export function PriceCell({ cellData }: DefaultCellComponentProps) {
  if (cellData === null || cellData === undefined || cellData === '') return <span style={{ color: '#cf222e' }}>no price</span>
  return <span style={{ whiteSpace: 'nowrap' }}>${Number(cellData).toFixed(2)}</span>
}
