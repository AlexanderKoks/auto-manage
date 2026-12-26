import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { env } from './lib/env'
import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Services } from './collections/Services'
import { Parts } from './collections/Parts'
import { Vehicles } from './collections/Vehicles'
import { Bookings } from './collections/Bookings'
import { BookingExceptions } from './collections/BookingExceptions'
import { Leads } from './collections/Leads'
import { Settings } from './globals/Settings'
import { HomePage } from './globals/HomePage'
import { LOCALES, DEFAULT_LOCALE } from './i18n/config'
import { ebayAccountDeletionChallenge, ebayAccountDeletionNotice } from './endpoints/ebayAccountDeletion'
import { ebayConnect, ebayOAuthCallback } from './endpoints/ebayOAuth'
import { EbayAccounts } from './collections/EbayAccounts'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  serverURL: env.SITE_URL,
  admin: {
    user: Users.slug,
    meta: { titleSuffix: ' · Mila Auto Group Admin', icons: [{ rel: 'icon', type: 'image/x-icon', url: '/favicon.ico' }] },
    importMap: { baseDir: path.resolve(dirname) },
    components: {
      beforeDashboard: ['/components/admin/Attention#Attention'],
      beforeNavLinks: ['/components/admin/ScheduleLink#ScheduleLink'],
      views: { schedule: { Component: '/components/admin/Schedule#Schedule', path: '/schedule', meta: { title: 'Schedule' } } },
    },
  },
  // Order = admin menu order: Inbox, Stock, Website, System (Company settings follow as a global).
  collections: [Bookings, BookingExceptions, Leads, Parts, Vehicles, Media, Services, Users, EbayAccounts],
  globals: [HomePage, Settings],
  endpoints: [ebayAccountDeletionChallenge, ebayAccountDeletionNotice, ebayConnect, ebayOAuthCallback],
  localization: {
    locales: LOCALES.map((code) => ({ code, label: code.toUpperCase() })),
    defaultLocale: DEFAULT_LOCALE,
    fallback: true, // untranslated ES/RU content falls back to English
  },
  editor: lexicalEditor(),
  secret: env.PAYLOAD_SECRET,
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: postgresAdapter({
    pool: { connectionString: env.DATABASE_URL },
    // Schema changes go through migrations in src/migrations; dev may auto-push.
    push: process.env.NODE_ENV !== 'production' && process.env.PAYLOAD_DB_PUSH !== 'false',
    migrationDir: path.resolve(dirname, 'migrations'),
  }),
  graphQL: { disable: true }, // not used; smaller attack surface
  sharp,
  plugins: [
    s3Storage({
      enabled: env.hasS3,
      // Same DB schema with or without S3 env, so migrations made locally match production.
      alwaysInsertFields: true,
      collections: { media: true },
      bucket: env.S3_BUCKET ?? '',
      config: {
        endpoint: env.S3_ENDPOINT,
        region: env.S3_REGION,
        forcePathStyle: true,
        credentials: {
          accessKeyId: env.S3_ACCESS_KEY_ID ?? '',
          secretAccessKey: env.S3_SECRET_ACCESS_KEY ?? '',
        },
      },
    }),
  ],
})
