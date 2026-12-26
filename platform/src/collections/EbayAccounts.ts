import type { CollectionConfig } from 'payload'
import { adminsOnly } from '../access/roles'
import { EBAY_ENVS } from '../lib/ebayAuth'

const never = () => false

/**
 * eBay seller accounts connected to the site through OAuth (one row per seller and environment).
 * Rows are created only by the OAuth callback (/api/ebay/oauth/callback); the refresh token is stored
 * encrypted and is never readable through the API or the admin. Delete a row to disconnect.
 */
export const EbayAccounts: CollectionConfig = {
  slug: 'ebay-accounts',
  labels: { singular: 'eBay account', plural: 'eBay accounts' },
  admin: {
    useAsTitle: 'username',
    defaultColumns: ['username', 'environment', 'status', 'refreshTokenExpiresAt', 'connectedAt'],
    group: 'System',
    description: 'eBay seller accounts the site may list for. Connect with the button below; the seller signs in on eBay and presses Agree.',
    components: { beforeListTable: ['/components/admin/EbayConnect#EbayConnect'] },
  },
  access: { read: adminsOnly, create: never, update: adminsOnly, delete: adminsOnly },
  fields: [
    { name: 'username', type: 'text', admin: { readOnly: true } },
    { name: 'ebayUserId', type: 'text', index: true, admin: { readOnly: true } },
    { name: 'environment', type: 'select', required: true, options: [...EBAY_ENVS], admin: { readOnly: true } },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'connected',
      options: ['connected', 'needs-reconnect'],
      admin: { readOnly: true, description: '"needs-reconnect": eBay refused the token. Connect again.' },
    },
    {
      name: 'refreshToken',
      type: 'text',
      access: { read: never, create: never, update: never },
      admin: { hidden: true },
    },
    { name: 'refreshTokenExpiresAt', type: 'date', admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'connectedAt', type: 'date', admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'connectedBy', type: 'relationship', relationTo: 'users', admin: { readOnly: true } },
  ],
}
