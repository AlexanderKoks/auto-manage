import type { CollectionConfig } from 'payload'
import { publishedOrStaff, rolesOr, staffFieldOnly } from '../access/roles'

export const Vehicles: CollectionConfig = {
  slug: 'vehicles',
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'vin', 'price', 'status'], group: 'Vehicles' },
  access: {
    read: publishedOrStaff('status', ['Available', 'Pending']),
    create: rolesOr(),
    update: rolesOr(),
    delete: rolesOr(),
  },
  hooks: {
    beforeChange: [
      ({ data }) => {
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
        { name: 'status', type: 'select', defaultValue: 'Draft', options: ['Draft', 'Available', 'Pending', 'Sold', 'Donor'] },
      ],
    },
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
        { name: 'price', type: 'number', min: 0, admin: { description: 'Advertised price incl. mandatory fees except tax/title/registration' } },
      ],
    },
    { name: 'photos', type: 'upload', relationTo: 'media', hasMany: true },
    { name: 'description', type: 'textarea', localized: true },
    { name: 'creditAppUrl', type: 'text', admin: { description: 'Dealer Essential credit application link' } },
    { name: 'internalNotes', type: 'textarea', access: { read: staffFieldOnly } },
  ],
}
