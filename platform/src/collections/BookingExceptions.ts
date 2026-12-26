import type { CollectionConfig } from 'payload'
import { rolesOr } from '../access/roles'
import { parseTimes } from '../lib/booking/availability'

/** Dates that differ from the weekly booking schedule: holidays, vacations, days with busy bays. */
export const BookingExceptions: CollectionConfig = {
  slug: 'booking-exceptions',
  labels: { singular: 'Closed day or limit', plural: 'Closed days & limits' },
  admin: {
    hidden: true, // online booking is off (2026-12-26), see platform/README.md
    group: 'Inbox',
    useAsTitle: 'note',
    defaultColumns: ['from', 'to', 'maxCars', 'note'],
    description: 'Holidays and days with fewer places. The usual week is in Company settings → Booking.',
  },
  access: {
    read: rolesOr('service-advisor'),
    create: rolesOr('service-advisor'),
    update: rolesOr('service-advisor'),
    delete: rolesOr('service-advisor'),
  },
  defaultSort: '-from',
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'from', label: 'Date', type: 'date', required: true, index: true, admin: { date: { pickerAppearance: 'dayOnly' } } },
        {
          name: 'to',
          label: 'Last date',
          type: 'date',
          index: true,
          admin: { date: { pickerAppearance: 'dayOnly' }, description: 'Only for several days in a row' },
          validate: (v: unknown, { siblingData }: { siblingData: { from?: string } }) =>
            !v || !siblingData.from || String(v).slice(0, 10) >= siblingData.from.slice(0, 10) || 'The last date is before the first one',
        },
      ],
    },
    { name: 'maxCars', label: 'Cars on this day', type: 'number', required: true, defaultValue: 0, min: 0, admin: { description: '0 = closed for bookings' } },
    {
      name: 'times',
      label: 'Drop-off times',
      type: 'text',
      validate: (v: unknown) => parseTimes(v as string) !== null || 'Use 24-hour times separated by commas, e.g. 09:00,10:00',
      admin: { description: 'Empty = the usual times of that weekday' },
    },
    { name: 'note', type: 'text', required: true, admin: { description: 'For staff only, e.g. Christmas' } },
  ],
}
