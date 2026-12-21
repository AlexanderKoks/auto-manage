import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'
import { rolesOr, staffFieldOnly, staffOnly } from '../access/roles'
import { VEHICLE_CHECKS, readinessFields } from '../lib/readiness'

const SALE_STATUSES = ['Available', 'Pending']

/**
 * Donor cars that parts come from (Parts → Donor vehicle). Staff only, never shown on the site.
 * Car sales live on the dealer site (milaautogroup.com, Dealer Essential) and listing sites, linked from
 * the menu via Company settings → Website → "Cars for sale link". The slug, the sale fields and the
 * Available/Pending statuses stay in the database so nothing is lost and no migration drops data.
 */
export const Vehicles: CollectionConfig = {
  slug: 'vehicles',
  labels: { singular: 'Donor car', plural: 'Donor cars' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'vin', 'mileage', 'status', 'readiness'],
    group: 'Stock',
    description:
      'Cars we take parts from. Enter the VIN and press "Decode VIN" to fill year, make and model. Cars for sale are listed on milaautogroup.com, not here.',
  },
  access: {
    read: staffOnly,
    create: rolesOr(),
    update: rolesOr(),
    delete: rolesOr(),
  },
  hooks: {
    beforeChange: [
      ({ data, req, originalDoc }) => {
        const all = { ...originalDoc, ...data }
        if (req.user && SALE_STATUSES.includes(all.status) && all.status !== originalDoc?.status)
          throw new APIError('Cars for sale are listed on milaautogroup.com. Here use Donor, Draft or Sold.', 400, undefined, true)
        data.name = [data.year, data.make, data.model, data.trim].filter(Boolean).join(' ')
        return data
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', admin: { readOnly: true } },
    {
      type: 'row',
      fields: [
        { name: 'vin', type: 'text', unique: true, minLength: 17, maxLength: 17 },
        {
          name: 'status',
          type: 'select',
          defaultValue: 'Donor',
          // Available/Pending are old sale statuses: kept (same order, same DB enum) so older records still open,
          // but a car cannot be switched to them any more (hook above)
          options: ['Draft', 'Available', 'Pending', 'Sold', 'Donor'],
          filterOptions: ({ options, data }) =>
            options.filter((o) => {
              const v = typeof o === 'string' ? o : o.value
              return !SALE_STATUSES.includes(v) || v === data?.status
            }),
        },
      ],
    },
    { name: 'vinDecode', type: 'ui', admin: { components: { Field: '/components/admin/VinDecode#VinDecode' } } },
    {
      type: 'row',
      fields: [
        { name: 'year', type: 'number', required: true },
        { name: 'make', type: 'text', required: true },
        { name: 'model', type: 'text', required: true },
        { name: 'trim', type: 'text' },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'mileage', type: 'number', min: 0 },
        // Old sale field, shown only on records that already have a price
        { name: 'price', type: 'number', min: 0, admin: { condition: (d) => d?.price != null } },
      ],
    },
    { name: 'photos', type: 'upload', relationTo: 'media', hasMany: true },
    { name: 'description', type: 'textarea', localized: true, admin: { description: 'Condition, damage, what is still on the car' } },
    { name: 'creditAppUrl', type: 'text', admin: { condition: (d) => Boolean(d?.creditAppUrl) } },
    { name: 'internalNotes', type: 'textarea', access: { read: staffFieldOnly } },
    ...readinessFields(VEHICLE_CHECKS),
  ],
}
