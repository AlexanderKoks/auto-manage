import type { Field } from 'payload'

export const toSlug = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')

/** URL slug generated from an English source field on first save; editable afterwards. */
export const slugField = (from: string): Field => ({
  name: 'slug',
  type: 'text',
  unique: true,
  index: true,
  admin: { position: 'sidebar', description: 'URL part. Generated from the English title.' },
  hooks: {
    beforeValidate: [
      ({ value, data, req }) => {
        if (value) return toSlug(String(value))
        const src = data?.[from]
        // localized fields arrive as a string for the current locale
        if (typeof src === 'string' && (req.locale === 'en' || !req.locale)) return toSlug(src)
        return value
      },
    ],
  },
})
