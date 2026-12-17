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
      name: 'shopPhoto',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'Home "how it works" photo, portrait 4:5, e.g. a technician showing a customer the part. Empty = placeholder' },
    },
    { name: 'showMap', type: 'checkbox', defaultValue: true, admin: { description: 'Show the Google map of the address on the home page (loads after a click)' } },
    {
      name: 'heroCar',
      type: 'group',
      admin: {
        description:
          'Home hero car, driving: a side photo with a transparent background (car facing right) and where its wheel centres are. The wheels are cut from the same photo and spun. Empty image = built-in demo Mercedes.',
      },
      fields: [
        { name: 'image', type: 'upload', relationTo: 'media' },
        {
          type: 'row',
          fields: [
            { name: 'rearX', type: 'number', defaultValue: 21.5, admin: { description: 'Rear hub centre, % of image width' } },
            { name: 'rearY', type: 'number', defaultValue: 76.737, admin: { description: 'Rear hub centre, % of image height' } },
            { name: 'frontX', type: 'number', defaultValue: 84.656, admin: { description: 'Front hub centre, % of width' } },
            { name: 'frontY', type: 'number', defaultValue: 76.863, admin: { description: 'Front hub centre, % of height' } },
            { name: 'rimD', type: 'number', defaultValue: 10, admin: { description: 'Spinning disc diameter (spokes inside the rim lip), % of image width' } },
          ],
        },
      ],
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
