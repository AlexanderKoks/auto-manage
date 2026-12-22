import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "parts" ADD COLUMN "ebay_category_id" numeric;
  ALTER TABLE "_parts_v" ADD COLUMN "version_ebay_category_id" numeric;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "parts" DROP COLUMN "ebay_category_id";
  ALTER TABLE "_parts_v" DROP COLUMN "version_ebay_category_id";`)
}
