import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_parts_category" AS ENUM('lighting', 'body', 'engine', 'electrical', 'other');
  CREATE TYPE "public"."enum_parts_grade" AS ENUM('A', 'B', 'C');
  CREATE TYPE "public"."enum__parts_v_version_category" AS ENUM('lighting', 'body', 'engine', 'electrical', 'other');
  CREATE TYPE "public"."enum__parts_v_version_grade" AS ENUM('A', 'B', 'C');
  ALTER TABLE "parts" ADD COLUMN "category" "enum_parts_category";
  ALTER TABLE "parts" ADD COLUMN "grade" "enum_parts_grade";
  ALTER TABLE "_parts_v" ADD COLUMN "version_category" "enum__parts_v_version_category";
  ALTER TABLE "_parts_v" ADD COLUMN "version_grade" "enum__parts_v_version_grade";
  CREATE INDEX "parts_category_idx" ON "parts" USING btree ("category");
  CREATE INDEX "_parts_v_version_version_category_idx" ON "_parts_v" USING btree ("version_category");`)
  // Backfill: same rules as guessPartCategory in collections/Parts.ts
  await db.execute(sql`
  UPDATE "parts" SET "category" = CASE
    WHEN lower("part_name") ~ '(light|lamp|led|bulb)' THEN 'lighting'::"enum_parts_category"
    WHEN lower("part_name") ~ '(fender|grille|bumper|molding|moulding|hood|door|panel|mirror|trim|quarter|spoiler)' THEN 'body'::"enum_parts_category"
    WHEN lower("part_name") ~ '(turbo|manifold|throttle|engine|intake|exhaust|pump|radiator|transmission)' THEN 'engine'::"enum_parts_category"
    WHEN lower("part_name") ~ '(module|sensor|switch|motor|ecu|harness|camera|radio|display)' THEN 'electrical'::"enum_parts_category"
    ELSE 'other'::"enum_parts_category" END
  WHERE "category" IS NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "parts_category_idx";
  DROP INDEX "_parts_v_version_version_category_idx";
  ALTER TABLE "parts" DROP COLUMN "category";
  ALTER TABLE "parts" DROP COLUMN "grade";
  ALTER TABLE "_parts_v" DROP COLUMN "version_category";
  ALTER TABLE "_parts_v" DROP COLUMN "version_grade";
  DROP TYPE "public"."enum_parts_category";
  DROP TYPE "public"."enum_parts_grade";
  DROP TYPE "public"."enum__parts_v_version_category";
  DROP TYPE "public"."enum__parts_v_version_grade";`)
}
