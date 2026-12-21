import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "vehicles" ALTER COLUMN "status" SET DEFAULT 'Donor';
  ALTER TABLE "settings" ALTER COLUMN "business_name" SET DEFAULT 'Mila Auto Group';
  ALTER TABLE "settings" ADD COLUMN "cars_for_sale_url" varchar DEFAULT 'https://milaautogroup.com';`)
  // Data: rename the brand on the live settings row, only where nobody typed a custom name
  await db.execute(sql`UPDATE "settings" SET "business_name" = 'Mila Auto Group' WHERE "business_name" = 'Mila Auto Service';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`UPDATE "settings" SET "business_name" = 'Mila Auto Service' WHERE "business_name" = 'Mila Auto Group';`)
  await db.execute(sql`
   ALTER TABLE "vehicles" ALTER COLUMN "status" SET DEFAULT 'Draft';
  ALTER TABLE "settings" ALTER COLUMN "business_name" SET DEFAULT 'Mila Auto Service';
  ALTER TABLE "settings" DROP COLUMN "cars_for_sale_url";`)
}
