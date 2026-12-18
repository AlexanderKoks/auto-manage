import type { CollectionConfig } from 'payload'
import { rolesOr } from '../access/roles'

/**
 * Service appointment requests. Created only by the server action (overrideAccess),
 * never through the public REST/GraphQL API.
 */
export const Bookings: CollectionConfig = {
  slug: 'bookings',
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'phone', 'service', 'preferredDate', 'status', 'createdAt'], group: 'Inbox', description: 'Service bookings from the website. Call the customer, then set the status.' },
  access: {
    create: () => false,
    read: rolesOr('service-advisor'),
    update: rolesOr('service-advisor'),
    delete: rolesOr(),
  },
  fields: [
    { name: 'status', type: 'select', defaultValue: 'New', index: true, options: ['New', 'Confirmed', 'Done', 'Cancelled', 'No-show'] },
    { name: 'service', type: 'relationship', relationTo: 'services' },
    {
      type: 'row',
      fields: [
        { name: 'preferredDate', type: 'date', admin: { date: { pickerAppearance: 'dayOnly' } } },
        { name: 'timeSlot', type: 'text' },
      ],
    },
    { name: 'vehicle', type: 'text', admin: { description: 'Year Make Model' } },
    {
      type: 'row',
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'phone', type: 'text', required: true },
        { name: 'email', type: 'email' },
      ],
    },
    { name: 'message', type: 'textarea' },
    ...consentFields(),
  ],
}

/** TCPA: store the exact consent text and time with the record. Shared with Leads. */
export function consentFields() {
  return [
    {
      type: 'collapsible' as const,
      label: 'Consent & source',
      admin: { initCollapsed: true },
      fields: [
        { name: 'smsConsent', type: 'checkbox' as const, defaultValue: false },
        { name: 'consentText', type: 'textarea' as const, admin: { readOnly: true } },
        { name: 'consentAt', type: 'date' as const, admin: { readOnly: true } },
        { name: 'locale', type: 'text' as const, admin: { readOnly: true } },
        { name: 'utm', type: 'json' as const, admin: { readOnly: true } },
      ],
    },
  ]
}
