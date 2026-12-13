import type { CollectionConfig } from 'payload'
import { rolesOr } from '../access/roles'
import { slugField } from '../lib/fields'

export const Services: CollectionConfig = {
  slug: 'services',
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'priceFrom', 'order', 'published'], group: 'Service' },
  access: {
    read: ({ req }) => (req.user ? true : { published: { equals: true } }),
    create: rolesOr('content-editor'),
    update: rolesOr('content-editor', 'service-advisor'),
    delete: rolesOr(),
  },
  defaultSort: 'order',
  fields: [
    { name: 'title', type: 'text', required: true, localized: true },
    slugField('title'),
    { name: 'summary', type: 'textarea', localized: true, admin: { description: 'One or two lines for cards' } },
    { name: 'body', type: 'richText', localized: true },
    {
      type: 'row',
      fields: [
        { name: 'priceFrom', type: 'number', min: 0, admin: { description: 'USD, "from" price. Empty = "Call for quote"' } },
        { name: 'durationMin', type: 'number', min: 0, admin: { description: 'Typical duration, minutes' } },
        { name: 'order', type: 'number', defaultValue: 100 },
      ],
    },
    { name: 'includes', type: 'array', localized: true, fields: [{ name: 'item', type: 'text', required: true }] },
    { name: 'image', type: 'upload', relationTo: 'media' },
    { name: 'published', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar' } },
  ],
}
