import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "settings" ADD COLUMN "hero_car_image_id" integer;
  ALTER TABLE "settings" ADD COLUMN "hero_car_rear_x" numeric DEFAULT 21.18;
  ALTER TABLE "settings" ADD COLUMN "hero_car_rear_y" numeric DEFAULT 77.49;
  ALTER TABLE "settings" ADD COLUMN "hero_car_front_x" numeric DEFAULT 84.59;
  ALTER TABLE "settings" ADD COLUMN "hero_car_front_y" numeric DEFAULT 76.51;
  ALTER TABLE "settings" ADD COLUMN "hero_car_rim_d" numeric DEFAULT 11.24;
  ALTER TABLE "settings" ADD CONSTRAINT "settings_hero_car_image_id_media_id_fk" FOREIGN KEY ("hero_car_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "settings_hero_car_hero_car_image_idx" ON "settings" USING btree ("hero_car_image_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "settings" DROP CONSTRAINT "settings_hero_car_image_id_media_id_fk";
  
  DROP INDEX "settings_hero_car_hero_car_image_idx";
  ALTER TABLE "settings" DROP COLUMN "hero_car_image_id";
  ALTER TABLE "settings" DROP COLUMN "hero_car_rear_x";
  ALTER TABLE "settings" DROP COLUMN "hero_car_rear_y";
  ALTER TABLE "settings" DROP COLUMN "hero_car_front_x";
  ALTER TABLE "settings" DROP COLUMN "hero_car_front_y";
  ALTER TABLE "settings" DROP COLUMN "hero_car_rim_d";`)
}
