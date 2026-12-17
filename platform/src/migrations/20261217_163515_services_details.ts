import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_services_category" AS ENUM('maintenance', 'repair', 'body');
  CREATE TABLE "services_signs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"item" varchar NOT NULL
  );
  
  CREATE TABLE "services_faq" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"q" varchar NOT NULL,
  	"a" varchar NOT NULL
  );
  
  ALTER TABLE "services" ADD COLUMN "category" "enum_services_category" DEFAULT 'repair';
  ALTER TABLE "services_locales" ADD COLUMN "time_text" varchar;
  ALTER TABLE "services_signs" ADD CONSTRAINT "services_signs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "services_faq" ADD CONSTRAINT "services_faq_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "services_signs_order_idx" ON "services_signs" USING btree ("_order");
  CREATE INDEX "services_signs_parent_id_idx" ON "services_signs" USING btree ("_parent_id");
  CREATE INDEX "services_signs_locale_idx" ON "services_signs" USING btree ("_locale");
  CREATE INDEX "services_faq_order_idx" ON "services_faq" USING btree ("_order");
  CREATE INDEX "services_faq_parent_id_idx" ON "services_faq" USING btree ("_parent_id");
  CREATE INDEX "services_faq_locale_idx" ON "services_faq" USING btree ("_locale");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "services_signs" CASCADE;
  DROP TABLE "services_faq" CASCADE;
  ALTER TABLE "services" DROP COLUMN "category";
  ALTER TABLE "services_locales" DROP COLUMN "time_text";
  DROP TYPE "public"."enum_services_category";`)
}
