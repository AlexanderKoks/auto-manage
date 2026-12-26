import type { CollectionConfig } from 'payload'
import { rolesOr } from '../access/roles'
import { slugField } from '../lib/fields'
import { SERVICE_CHECKS, readinessFields } from '../lib/readiness'

export const Services: CollectionConfig = {
  slug: 'services',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'priceFrom', 'order', 'published', 'readiness'],
    group: 'Website',
    description: 'Services on the website. Order = position in lists. Switch the language at the top to fill ES and RU.',
  },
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
    {
      type: 'row',
      fields: [
        {
          name: 'category',
          type: 'select',
          defaultValue: 'repair',
          options: [
            { label: 'Maintenance', value: 'maintenance' },
            { label: 'Repair', value: 'repair' },
            { label: 'Body & paint', value: 'body' },
          ],
          admin: { description: 'Filter tab on the services page' },
        },
        { name: 'timeText', type: 'text', localized: true, admin: { description: 'Shown time, e.g. "45–60 min". Empty = from duration, or "after inspection"' } },
      ],
    },
    {
      type: 'row',
      admin: { condition: () => false }, // online booking is off (2026-12-26), see platform/README.md
      fields: [
        {
          name: 'bookingMode',
          label: 'Online booking',
          type: 'select',
          defaultValue: 'dropoff',
          options: [
            { label: 'Drop-off for the work', value: 'dropoff' },
            { label: 'Inspection and estimate first', value: 'inspection' },
            { label: 'Not online, call only', value: 'off' },
          ],
          admin: { description: 'What the customer books on the site' },
        },
        { name: 'maxPerDay', label: 'Max per day', type: 'number', min: 0, admin: { description: 'Limit for this service only. Empty = just the limit of the day' } },
      ],
    },
    { name: 'includes', type: 'array', localized: true, fields: [{ name: 'item', type: 'text', required: true }] },
    { name: 'signs', type: 'array', localized: true, admin: { description: '"Signs you need it" chips on the service page' }, fields: [{ name: 'item', type: 'text', required: true }] },
    {
      name: 'faq',
      type: 'array',
      localized: true,
      admin: { description: 'Questions on the service page. Empty = the shop-wide questions' },
      fields: [
        { name: 'q', type: 'text', required: true },
        { name: 'a', type: 'textarea', required: true },
      ],
    },
    { name: 'image', type: 'upload', relationTo: 'media' },
    { name: 'published', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar' } },
    ...readinessFields(SERVICE_CHECKS),
  ],
}
