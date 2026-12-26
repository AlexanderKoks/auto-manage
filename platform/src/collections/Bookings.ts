import type { CollectionConfig } from 'payload'
import { rolesOr } from '../access/roles'
import { guardPlace } from '../lib/booking/guard'
import { SHOP_TZ } from '../lib/booking/time'

/**
 * Service bookings. Not in use: the site takes calls only and staff do not see this list. Visitors can neither read nor create them through the API.
 * guardPlace checks the free places on every save, whoever makes it.
 */
export const Bookings: CollectionConfig = {
  slug: 'bookings',
  // Online booking is off (2026-12-26): hidden from the menu, records and rules stay. See platform/README.md.
  admin: { hidden: true, useAsTitle: 'name', defaultColumns: ['startsAt', 'name', 'phone', 'vehicle', 'service', 'status', 'source'], group: 'Inbox', description: 'All service bookings. Add calls and walk-ins here too: the site counts them and hides the taken places.' },
  defaultSort: '-startsAt',
  hooks: { beforeChange: [guardPlace] },
  access: {
    create: rolesOr('service-advisor'),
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
        {
          name: 'startsAt',
          label: 'Visit (Dallas time)',
          type: 'date',
          index: true,
          timezone: { defaultTimezone: SHOP_TZ, supportedTimezones: [{ label: 'Dallas', value: SHOP_TZ }] },
          admin: { date: { pickerAppearance: 'dayAndTime', timeIntervals: 30 } },
          // Old requests without a time stay editable; a new booking always needs one
          validate: (v: unknown, { operation }: { operation?: string }) => Boolean(v) || operation !== 'create' || 'Pick the day and time',
        },
        {
          name: 'source',
          type: 'select',
          defaultValue: 'Phone',
          options: ['Website', 'Phone', 'Walk-in'],
          admin: { description: 'How the customer booked' },
        },
      ],
    },
    {
      name: 'overLimit',
      label: 'Allow over the limit',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Tick to take the car even if the day or time is full or closed' },
    },
    // Replaced by startsAt (2026-12-21). Kept so old rows and the version running during a deploy stay readable.
    { name: 'preferredDate', type: 'date', admin: { hidden: true } },
    { name: 'timeSlot', type: 'text', admin: { hidden: true } },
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
