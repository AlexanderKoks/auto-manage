import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_parts_ebay_shipping" AS ENUM('standard', 'oversize', 'pickup');
  CREATE TYPE "public"."enum__parts_v_version_ebay_shipping" AS ENUM('standard', 'oversize', 'pickup');
  ALTER TABLE "parts" ADD COLUMN "package_weight" numeric;
  ALTER TABLE "parts" ADD COLUMN "package_length" numeric;
  ALTER TABLE "parts" ADD COLUMN "package_width" numeric;
  ALTER TABLE "parts" ADD COLUMN "package_height" numeric;
  ALTER TABLE "parts" ADD COLUMN "ebay_uploaded" boolean DEFAULT false;
  ALTER TABLE "parts" ADD COLUMN "ebay_shipping" "enum_parts_ebay_shipping";
  ALTER TABLE "_parts_v" ADD COLUMN "version_package_weight" numeric;
  ALTER TABLE "_parts_v" ADD COLUMN "version_package_length" numeric;
  ALTER TABLE "_parts_v" ADD COLUMN "version_package_width" numeric;
  ALTER TABLE "_parts_v" ADD COLUMN "version_package_height" numeric;
  ALTER TABLE "_parts_v" ADD COLUMN "version_ebay_uploaded" boolean DEFAULT false;
  ALTER TABLE "_parts_v" ADD COLUMN "version_ebay_shipping" "enum__parts_v_version_ebay_shipping";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "parts" DROP COLUMN "package_weight";
  ALTER TABLE "parts" DROP COLUMN "package_length";
  ALTER TABLE "parts" DROP COLUMN "package_width";
  ALTER TABLE "parts" DROP COLUMN "package_height";
  ALTER TABLE "parts" DROP COLUMN "ebay_uploaded";
  ALTER TABLE "parts" DROP COLUMN "ebay_shipping";
  ALTER TABLE "_parts_v" DROP COLUMN "version_package_weight";
  ALTER TABLE "_parts_v" DROP COLUMN "version_package_length";
  ALTER TABLE "_parts_v" DROP COLUMN "version_package_width";
  ALTER TABLE "_parts_v" DROP COLUMN "version_package_height";
  ALTER TABLE "_parts_v" DROP COLUMN "version_ebay_uploaded";
  ALTER TABLE "_parts_v" DROP COLUMN "version_ebay_shipping";
  DROP TYPE "public"."enum_parts_ebay_shipping";
  DROP TYPE "public"."enum__parts_v_version_ebay_shipping";`)
}
