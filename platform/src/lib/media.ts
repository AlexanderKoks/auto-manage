import type { Media } from '@/payload-types'

type Size = 'thumb' | 'card' | 'hero'

/** Picks a generated size when available. Works the same for local disk and S3/R2 storage. */
export function mediaUrl(m: Media | number | null | undefined, size?: Size): string | null {
  if (!m || typeof m === 'number') return null
  const sized = size ? m.sizes?.[size]?.url : null
  return sized || m.url || null
}
