import type { CollectionConfig } from 'payload'
import { anyone, staffOnly } from '../access/roles'
import { ebayPhotoEndpoint } from '../endpoints/ebay'

export const Media: CollectionConfig = {
  slug: 'media',
  admin: { group: 'Stock', description: 'All photos and files. Upload here or straight from a part, car or service.' },
  endpoints: [ebayPhotoEndpoint],
  access: { read: anyone, create: staffOnly, update: staffOnly, delete: staffOnly },
  fields: [{ name: 'alt', type: 'text', required: true, localized: true }],
  upload: {
    mimeTypes: ['image/*'],
    imageSizes: [
      { name: 'thumb', width: 400, height: 300, position: 'centre' },
      { name: 'card', width: 800 },
      { name: 'hero', width: 1600 },
    ],
    adminThumbnail: 'thumb',
    formatOptions: { format: 'webp', options: { quality: 82 } },
  },
}
