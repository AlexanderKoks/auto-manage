import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "settings" ALTER COLUMN "business_name" SET DEFAULT 'Mila Auto';`)
  // Data: rename the brand on the live settings row, only where nobody typed a custom name
  await db.execute(sql`UPDATE "settings" SET "business_name" = 'Mila Auto' WHERE "business_name" = 'Mila Auto Group';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "settings" ALTER COLUMN "business_name" SET DEFAULT 'Mila Auto Group';`)
  await db.execute(sql`UPDATE "settings" SET "business_name" = 'Mila Auto Group' WHERE "business_name" = 'Mila Auto';`)
}
