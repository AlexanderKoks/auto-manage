import type { CollectionConfig } from 'payload'
import { rolesOr } from '../access/roles'
import { consentFields } from './Bookings'

export const Leads: CollectionConfig = {
  slug: 'leads',
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'type', 'phone', 'status', 'createdAt'], group: 'Inbox', description: 'Questions and requests from the website: parts and general. Car sale leads go to the dealer site.' },
  access: {
    create: () => false,
    read: rolesOr('service-advisor', 'parts-editor'),
    update: rolesOr('service-advisor', 'parts-editor'),
    delete: rolesOr(),
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'type', type: 'select', required: true, defaultValue: 'general', options: ['part', 'vehicle', 'service', 'trade-in', 'general'] },
        { name: 'status', type: 'select', defaultValue: 'New', index: true, options: ['New', 'Contacted', 'Won', 'Lost'] },
        { name: 'assignedTo', type: 'relationship', relationTo: 'users' },
      ],
    },
    { name: 'part', type: 'relationship', relationTo: 'parts' },
    { name: 'vehicleRef', type: 'relationship', relationTo: 'vehicles' },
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
