import type { GlobalConfig } from 'payload'
import { rolesOr } from '../access/roles'

/** Business facts shown site-wide. Placeholders until confirmed by the owner. */
export const Settings: GlobalConfig = {
  slug: 'settings',
  admin: { group: 'Settings' },
  access: { read: () => true, update: rolesOr() },
  fields: [
    { name: 'businessName', type: 'text', defaultValue: 'Mila Auto Service' },
    { name: 'phone', type: 'text', admin: { description: 'Public phone. UNCONFIRMED: (469) 587-7645 vs (214) 430-1648' } },
    { name: 'email', type: 'email' },
    {
      name: 'address',
      type: 'group',
      fields: [
        { name: 'street', type: 'text', defaultValue: '11310 Plano Rd Ste C' },
        { name: 'city', type: 'text', defaultValue: 'Dallas' },
        { name: 'region', type: 'text', defaultValue: 'TX' },
        { name: 'zip', type: 'text', defaultValue: '75243' },
      ],
    },
    {
      name: 'hours',
      type: 'array',
      fields: [
        { name: 'days', type: 'text', required: true, admin: { description: 'e.g. Mon–Fri' } },
        { name: 'open', type: 'text', admin: { description: '09:00' } },
        { name: 'close', type: 'text', admin: { description: '18:00' } },
        { name: 'closed', type: 'checkbox' },
      ],
    },
    { name: 'timeSlots', type: 'text', defaultValue: '09:00,10:30,12:00,13:30,15:00,16:30', admin: { description: 'Booking slots, comma separated' } },
    { name: 'announcement', type: 'text', localized: true },
    {
      name: 'heroSpin',
      type: 'upload',
      relationTo: 'media',
      hasMany: true,
      maxRows: 36,
      admin: {
        description:
          'Home hero car turntable: photos of one car from evenly spaced angles, in turning order (front, front-left, left, … ). Same camera distance and a transparent or plain background work best. Empty = built-in demo frames.',
      },
    },
    {
      name: 'social',
      type: 'group',
      fields: [
        { name: 'instagram', type: 'text' },
        { name: 'youtube', type: 'text' },
        { name: 'facebook', type: 'text' },
        { name: 'google', type: 'text', admin: { description: 'Google Business Profile link' } },
      ],
    },
  ],
}
