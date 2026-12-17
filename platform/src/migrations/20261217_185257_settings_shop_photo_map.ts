import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "settings" ADD COLUMN "shop_photo_id" integer;
  ALTER TABLE "settings" ADD COLUMN "show_map" boolean DEFAULT true;
  ALTER TABLE "settings" ADD CONSTRAINT "settings_shop_photo_id_media_id_fk" FOREIGN KEY ("shop_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "settings_shop_photo_idx" ON "settings" USING btree ("shop_photo_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "settings" DROP CONSTRAINT "settings_shop_photo_id_media_id_fk";
  
  DROP INDEX "settings_shop_photo_idx";
  ALTER TABLE "settings" DROP COLUMN "shop_photo_id";
  ALTER TABLE "settings" DROP COLUMN "show_map";`)
}
