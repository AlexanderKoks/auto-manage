import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "parts" ALTER COLUMN "make" DROP NOT NULL;
  ALTER TABLE "parts" ALTER COLUMN "model" DROP NOT NULL;
  ALTER TABLE "parts" ALTER COLUMN "year_from" DROP NOT NULL;
  ALTER TABLE "_parts_v" ALTER COLUMN "version_make" DROP NOT NULL;
  ALTER TABLE "_parts_v" ALTER COLUMN "version_model" DROP NOT NULL;
  ALTER TABLE "_parts_v" ALTER COLUMN "version_year_from" DROP NOT NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "parts" ALTER COLUMN "make" SET NOT NULL;
  ALTER TABLE "parts" ALTER COLUMN "model" SET NOT NULL;
  ALTER TABLE "parts" ALTER COLUMN "year_from" SET NOT NULL;
  ALTER TABLE "_parts_v" ALTER COLUMN "version_make" SET NOT NULL;
  ALTER TABLE "_parts_v" ALTER COLUMN "version_model" SET NOT NULL;
  ALTER TABLE "_parts_v" ALTER COLUMN "version_year_from" SET NOT NULL;`)
}
