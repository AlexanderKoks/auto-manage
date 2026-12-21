import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_bookings_startsat_tz" AS ENUM('America/Chicago');
  CREATE TYPE "public"."enum_bookings_source" AS ENUM('Website', 'Phone', 'Walk-in');
  CREATE TYPE "public"."enum_services_booking_mode" AS ENUM('dropoff', 'inspection', 'off');
  CREATE TABLE "booking_exceptions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"from" timestamp(3) with time zone NOT NULL,
  	"to" timestamp(3) with time zone,
  	"max_cars" numeric DEFAULT 0 NOT NULL,
  	"times" varchar,
  	"note" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "settings" ALTER COLUMN "time_slots" DROP DEFAULT;
  ALTER TABLE "bookings" ADD COLUMN "starts_at" timestamp(3) with time zone;
  ALTER TABLE "bookings" ADD COLUMN "startsat_tz" "enum_bookings_startsat_tz" DEFAULT 'America/Chicago';
  ALTER TABLE "bookings" ADD COLUMN "source" "enum_bookings_source" DEFAULT 'Phone';
  ALTER TABLE "bookings" ADD COLUMN "over_limit" boolean DEFAULT false;
  ALTER TABLE "services" ADD COLUMN "booking_mode" "enum_services_booking_mode" DEFAULT 'dropoff';
  ALTER TABLE "services" ADD COLUMN "max_per_day" numeric;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "booking_exceptions_id" integer;
  ALTER TABLE "settings" ADD COLUMN "booking_max_per_time" numeric DEFAULT 1;
  ALTER TABLE "settings" ADD COLUMN "booking_notice_hours" numeric DEFAULT 3;
  ALTER TABLE "settings" ADD COLUMN "booking_days_ahead" numeric DEFAULT 30;
  ALTER TABLE "settings" ADD COLUMN "booking_week_mon_times" varchar DEFAULT '09:00,10:00,11:00,12:00,13:00,14:00,15:00,16:00';
  ALTER TABLE "settings" ADD COLUMN "booking_week_mon_max_cars" numeric DEFAULT 4;
  ALTER TABLE "settings" ADD COLUMN "booking_week_tue_times" varchar DEFAULT '09:00,10:00,11:00,12:00,13:00,14:00,15:00,16:00';
  ALTER TABLE "settings" ADD COLUMN "booking_week_tue_max_cars" numeric DEFAULT 4;
  ALTER TABLE "settings" ADD COLUMN "booking_week_wed_times" varchar DEFAULT '09:00,10:00,11:00,12:00,13:00,14:00,15:00,16:00';
  ALTER TABLE "settings" ADD COLUMN "booking_week_wed_max_cars" numeric DEFAULT 4;
  ALTER TABLE "settings" ADD COLUMN "booking_week_thu_times" varchar DEFAULT '09:00,10:00,11:00,12:00,13:00,14:00,15:00,16:00';
  ALTER TABLE "settings" ADD COLUMN "booking_week_thu_max_cars" numeric DEFAULT 4;
  ALTER TABLE "settings" ADD COLUMN "booking_week_fri_times" varchar DEFAULT '09:00,10:00,11:00,12:00,13:00,14:00,15:00,16:00';
  ALTER TABLE "settings" ADD COLUMN "booking_week_fri_max_cars" numeric DEFAULT 4;
  ALTER TABLE "settings" ADD COLUMN "booking_week_sat_times" varchar DEFAULT '10:00,11:00,12:00,13:00,14:00';
  ALTER TABLE "settings" ADD COLUMN "booking_week_sat_max_cars" numeric DEFAULT 2;
  ALTER TABLE "settings" ADD COLUMN "booking_week_sun_times" varchar DEFAULT '';
  ALTER TABLE "settings" ADD COLUMN "booking_week_sun_max_cars" numeric DEFAULT 0;
  CREATE INDEX "booking_exceptions_from_idx" ON "booking_exceptions" USING btree ("from");
  CREATE INDEX "booking_exceptions_to_idx" ON "booking_exceptions" USING btree ("to");
  CREATE INDEX "booking_exceptions_updated_at_idx" ON "booking_exceptions" USING btree ("updated_at");
  CREATE INDEX "booking_exceptions_created_at_idx" ON "booking_exceptions" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_booking_exceptions_fk" FOREIGN KEY ("booking_exceptions_id") REFERENCES "public"."booking_exceptions"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "bookings_starts_at_idx" ON "bookings" USING btree ("starts_at");
  CREATE INDEX "payload_locked_documents_rels_booking_exceptions_id_idx" ON "payload_locked_documents_rels" USING btree ("booking_exceptions_id");`)
  // Data: every earlier booking came from the site; its day and time move to the new field (Dallas time)
  await db.execute(sql`UPDATE "bookings" SET "source" = 'Website';`)
  await db.execute(sql`UPDATE "bookings"
    SET "starts_at" = (("preferred_date" AT TIME ZONE 'UTC')::date + "time_slot"::time) AT TIME ZONE 'America/Chicago'
    WHERE "preferred_date" IS NOT NULL AND "time_slot" ~ '^([01]?[0-9]|2[0-3]):[0-5][0-9]$';`)
  // Body work takes days and is priced after a look, so online customers book the inspection
  await db.execute(sql`UPDATE "services" SET "booking_mode" = 'inspection' WHERE "category" = 'body';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "booking_exceptions" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "booking_exceptions" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_booking_exceptions_fk";
  
  DROP INDEX "bookings_starts_at_idx";
  DROP INDEX "payload_locked_documents_rels_booking_exceptions_id_idx";
  ALTER TABLE "settings" ALTER COLUMN "time_slots" SET DEFAULT '09:00,10:30,12:00,13:30,15:00,16:30';
  ALTER TABLE "bookings" DROP COLUMN "starts_at";
  ALTER TABLE "bookings" DROP COLUMN "startsat_tz";
  ALTER TABLE "bookings" DROP COLUMN "source";
  ALTER TABLE "bookings" DROP COLUMN "over_limit";
  ALTER TABLE "services" DROP COLUMN "booking_mode";
  ALTER TABLE "services" DROP COLUMN "max_per_day";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "booking_exceptions_id";
  ALTER TABLE "settings" DROP COLUMN "booking_max_per_time";
  ALTER TABLE "settings" DROP COLUMN "booking_notice_hours";
  ALTER TABLE "settings" DROP COLUMN "booking_days_ahead";
  ALTER TABLE "settings" DROP COLUMN "booking_week_mon_times";
  ALTER TABLE "settings" DROP COLUMN "booking_week_mon_max_cars";
  ALTER TABLE "settings" DROP COLUMN "booking_week_tue_times";
  ALTER TABLE "settings" DROP COLUMN "booking_week_tue_max_cars";
  ALTER TABLE "settings" DROP COLUMN "booking_week_wed_times";
  ALTER TABLE "settings" DROP COLUMN "booking_week_wed_max_cars";
  ALTER TABLE "settings" DROP COLUMN "booking_week_thu_times";
  ALTER TABLE "settings" DROP COLUMN "booking_week_thu_max_cars";
  ALTER TABLE "settings" DROP COLUMN "booking_week_fri_times";
  ALTER TABLE "settings" DROP COLUMN "booking_week_fri_max_cars";
  ALTER TABLE "settings" DROP COLUMN "booking_week_sat_times";
  ALTER TABLE "settings" DROP COLUMN "booking_week_sat_max_cars";
  ALTER TABLE "settings" DROP COLUMN "booking_week_sun_times";
  ALTER TABLE "settings" DROP COLUMN "booking_week_sun_max_cars";
  DROP TYPE "public"."enum_bookings_startsat_tz";
  DROP TYPE "public"."enum_bookings_source";
  DROP TYPE "public"."enum_services_booking_mode";`)
}
