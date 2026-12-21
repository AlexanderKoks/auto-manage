import type { GlobalConfig } from 'payload'
import { rolesOr } from '../access/roles'

/** Business facts shown site-wide. Placeholders until confirmed by the owner. */
export const Settings: GlobalConfig = {
  slug: 'settings',
  label: 'Company settings',
  admin: { group: 'Company' },
  access: { read: () => true, update: rolesOr() },
  fields: [
    {
      type: 'tabs',
      // Unnamed tabs only group the form; the stored data and database columns stay the same.
      tabs: [
        {
          label: 'Company',
          description:
            'Entered once, used everywhere: header, footer, contact block, booking and Google business data.',
          fields: [
            {
              name: 'contactsConfirmed',
              label: 'Show real contacts on the site',
              type: 'checkbox',
              defaultValue: false,
              admin: {
                description:
                  'Off: the site shows placeholders, (214) [000-0000] and [hours], with no call links. Turn on only after the owner confirms the phone and hours below.',
              },
            },
            { name: 'businessName', type: 'text', defaultValue: 'Mila Auto Group' },
            {
              name: 'phone',
              type: 'text',
              admin: {
                description:
                  'Public phone. NOT CONFIRMED yet: (469) 587-7645 or (214) 430-1648. The site shows a placeholder until the owner confirms.',
              },
            },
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
                {
                  name: 'days',
                  type: 'text',
                  required: true,
                  admin: { description: 'e.g. Mon–Fri' },
                },
                { name: 'open', type: 'text', admin: { description: '09:00' } },
                { name: 'close', type: 'text', admin: { description: '18:00' } },
                { name: 'closed', type: 'checkbox' },
              ],
            },
            {
              name: 'social',
              type: 'group',
              fields: [
                { name: 'instagram', type: 'text' },
                { name: 'youtube', type: 'text' },
                { name: 'facebook', type: 'text' },
                {
                  name: 'google',
                  type: 'text',
                  admin: { description: 'Google Business Profile link' },
                },
              ],
            },
          ],
        },
        {
          label: 'Booking',
          description: 'Online booking on /book.',
          fields: [
            {
              name: 'timeSlots',
              type: 'text',
              defaultValue: '09:00,10:30,12:00,13:30,15:00,16:30',
              admin: {
                description:
                  'Start times offered on /book, 24-hour, comma separated, e.g. 09:00,10:30,12:00',
              },
            },
          ],
        },
        {
          label: 'Website',
          description: 'Site-wide bits: top announcement bar, cars for sale link, home page photo and map.',
          fields: [
            {
              name: 'announcement',
              type: 'text',
              localized: true,
              admin: {
                description:
                  'Optional line at the top of every page, e.g. a holiday schedule. Empty = hidden',
              },
            },
            {
              name: 'carsForSaleUrl',
              label: 'Cars for sale link',
              type: 'text',
              defaultValue: 'https://milaautogroup.com',
              validate: (v: string | null | undefined) =>
                !v || /^https:\/\/[^\s]+$/.test(v) || 'Use a full https:// address, or leave empty',
              admin: {
                description:
                  'Car sales are not on this site. The "Cars for sale" link in the menu and footer opens this address in a new tab (dealer site, CarGurus…). Empty = link hidden',
              },
            },
            {
              name: 'shopPhoto',
              type: 'upload',
              relationTo: 'media',
              admin: {
                description:
                  'Home "how it works" photo, portrait 4:5, e.g. a technician showing a customer the part. Empty = placeholder',
              },
            },
            {
              name: 'showMap',
              type: 'checkbox',
              defaultValue: true,
              admin: {
                description:
                  'Show the Google map of the address on the home page (loads after a click)',
              },
            },
          ],
        },
        {
          label: 'Design',
          description:
            'Technical settings of the home page animation. Change only if you replace the hero car photo.',
          fields: [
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
                    {
                      name: 'rearX',
                      type: 'number',
                      defaultValue: 21.5,
                      admin: { description: 'Rear hub centre, % of image width' },
                    },
                    {
                      name: 'rearY',
                      type: 'number',
                      defaultValue: 76.737,
                      admin: { description: 'Rear hub centre, % of image height' },
                    },
                    {
                      name: 'frontX',
                      type: 'number',
                      defaultValue: 84.656,
                      admin: { description: 'Front hub centre, % of width' },
                    },
                    {
                      name: 'frontY',
                      type: 'number',
                      defaultValue: 76.863,
                      admin: { description: 'Front hub centre, % of height' },
                    },
                    {
                      name: 'rimD',
                      type: 'number',
                      defaultValue: 10,
                      admin: {
                        description:
                          'Spinning disc diameter (spokes inside the rim lip), % of image width',
                      },
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
}
