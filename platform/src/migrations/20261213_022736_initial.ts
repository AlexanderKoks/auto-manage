import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."_locales" AS ENUM('en', 'es', 'ru');
  CREATE TYPE "public"."enum_parts_status" AS ENUM('Draft', 'Ready', 'Listed', 'Sold', 'Shipped');
  CREATE TYPE "public"."enum_parts_condition" AS ENUM('New', 'Used', 'Remanufactured', 'For parts');
  CREATE TYPE "public"."enum__parts_v_version_status" AS ENUM('Draft', 'Ready', 'Listed', 'Sold', 'Shipped');
  CREATE TYPE "public"."enum__parts_v_version_condition" AS ENUM('New', 'Used', 'Remanufactured', 'For parts');
  CREATE TYPE "public"."enum_vehicles_status" AS ENUM('Draft', 'Available', 'Pending', 'Sold', 'Donor');
  CREATE TYPE "public"."enum_bookings_status" AS ENUM('New', 'Confirmed', 'Done', 'Cancelled', 'No-show');
  CREATE TYPE "public"."enum_leads_type" AS ENUM('part', 'vehicle', 'service', 'trade-in', 'general');
  CREATE TYPE "public"."enum_leads_status" AS ENUM('New', 'Contacted', 'Won', 'Lost');
  CREATE TYPE "public"."enum_users_roles" AS ENUM('owner', 'admin', 'parts-editor', 'service-advisor', 'content-editor');
  CREATE TABLE "services_includes" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"item" varchar NOT NULL
  );
  
  CREATE TABLE "services" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"slug" varchar,
  	"price_from" numeric,
  	"duration_min" numeric,
  	"order" numeric DEFAULT 100,
  	"image_id" integer,
  	"published" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "services_locales" (
  	"title" varchar NOT NULL,
  	"summary" varchar,
  	"body" jsonb,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "parts_fitments" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"make" varchar NOT NULL,
  	"model" varchar NOT NULL,
  	"year_from" numeric,
  	"year_to" numeric,
  	"notes" varchar
  );
  
  CREATE TABLE "parts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"sku" varchar NOT NULL,
  	"status" "enum_parts_status" DEFAULT 'Draft' NOT NULL,
  	"title" varchar,
  	"title_override" boolean,
  	"make" varchar NOT NULL,
  	"model" varchar NOT NULL,
  	"year_from" numeric NOT NULL,
  	"year_to" numeric,
  	"part_name" varchar NOT NULL,
  	"position" varchar,
  	"title_extra" varchar,
  	"oem_number" varchar,
  	"partslink_number" varchar,
  	"manufacturer" varchar,
  	"condition" "enum_parts_condition" DEFAULT 'Used',
  	"price" numeric,
  	"quantity" numeric DEFAULT 1,
  	"diagram_id" integer,
  	"ebay_url" varchar,
  	"donor_vehicle_id" integer,
  	"location" varchar,
  	"internal_notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "parts_locales" (
  	"description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "parts_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  CREATE TABLE "_parts_v_version_fitments" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"make" varchar NOT NULL,
  	"model" varchar NOT NULL,
  	"year_from" numeric,
  	"year_to" numeric,
  	"notes" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_parts_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_sku" varchar NOT NULL,
  	"version_status" "enum__parts_v_version_status" DEFAULT 'Draft' NOT NULL,
  	"version_title" varchar,
  	"version_title_override" boolean,
  	"version_make" varchar NOT NULL,
  	"version_model" varchar NOT NULL,
  	"version_year_from" numeric NOT NULL,
  	"version_year_to" numeric,
  	"version_part_name" varchar NOT NULL,
  	"version_position" varchar,
  	"version_title_extra" varchar,
  	"version_oem_number" varchar,
  	"version_partslink_number" varchar,
  	"version_manufacturer" varchar,
  	"version_condition" "enum__parts_v_version_condition" DEFAULT 'Used',
  	"version_price" numeric,
  	"version_quantity" numeric DEFAULT 1,
  	"version_diagram_id" integer,
  	"version_ebay_url" varchar,
  	"version_donor_vehicle_id" integer,
  	"version_location" varchar,
  	"version_internal_notes" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_parts_v_locales" (
  	"version_description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_parts_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  CREATE TABLE "vehicles" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"vin" varchar,
  	"status" "enum_vehicles_status" DEFAULT 'Draft',
  	"year" numeric NOT NULL,
  	"make" varchar NOT NULL,
  	"model" varchar NOT NULL,
  	"trim" varchar,
  	"mileage" numeric,
  	"price" numeric,
  	"credit_app_url" varchar,
  	"internal_notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "vehicles_locales" (
  	"description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "vehicles_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  CREATE TABLE "bookings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"status" "enum_bookings_status" DEFAULT 'New',
  	"service_id" integer,
  	"preferred_date" timestamp(3) with time zone,
  	"time_slot" varchar,
  	"vehicle" varchar,
  	"name" varchar NOT NULL,
  	"phone" varchar NOT NULL,
  	"email" varchar,
  	"message" varchar,
  	"sms_consent" boolean DEFAULT false,
  	"consent_text" varchar,
  	"consent_at" timestamp(3) with time zone,
  	"locale" varchar,
  	"utm" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "leads" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"type" "enum_leads_type" DEFAULT 'general' NOT NULL,
  	"status" "enum_leads_status" DEFAULT 'New',
  	"assigned_to_id" integer,
  	"part_id" integer,
  	"vehicle_ref_id" integer,
  	"name" varchar NOT NULL,
  	"phone" varchar NOT NULL,
  	"email" varchar,
  	"message" varchar,
  	"sms_consent" boolean DEFAULT false,
  	"consent_text" varchar,
  	"consent_at" timestamp(3) with time zone,
  	"locale" varchar,
  	"utm" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric,
  	"sizes_thumb_url" varchar,
  	"sizes_thumb_width" numeric,
  	"sizes_thumb_height" numeric,
  	"sizes_thumb_mime_type" varchar,
  	"sizes_thumb_filesize" numeric,
  	"sizes_thumb_filename" varchar,
  	"sizes_card_url" varchar,
  	"sizes_card_width" numeric,
  	"sizes_card_height" numeric,
  	"sizes_card_mime_type" varchar,
  	"sizes_card_filesize" numeric,
  	"sizes_card_filename" varchar,
  	"sizes_hero_url" varchar,
  	"sizes_hero_width" numeric,
  	"sizes_hero_height" numeric,
  	"sizes_hero_mime_type" varchar,
  	"sizes_hero_filesize" numeric,
  	"sizes_hero_filename" varchar
  );
  
  CREATE TABLE "media_locales" (
  	"alt" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "users_roles" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_users_roles",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"services_id" integer,
  	"parts_id" integer,
  	"vehicles_id" integer,
  	"bookings_id" integer,
  	"leads_id" integer,
  	"media_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "settings_hours" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"days" varchar NOT NULL,
  	"open" varchar,
  	"close" varchar,
  	"closed" boolean
  );
  
  CREATE TABLE "settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"business_name" varchar DEFAULT 'Mila Auto Service',
  	"phone" varchar,
  	"email" varchar,
  	"address_street" varchar DEFAULT '11310 Plano Rd Ste C',
  	"address_city" varchar DEFAULT 'Dallas',
  	"address_region" varchar DEFAULT 'TX',
  	"address_zip" varchar DEFAULT '75243',
  	"time_slots" varchar DEFAULT '09:00,10:30,12:00,13:30,15:00,16:30',
  	"social_instagram" varchar,
  	"social_youtube" varchar,
  	"social_facebook" varchar,
  	"social_google" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "settings_locales" (
  	"announcement" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  ALTER TABLE "services_includes" ADD CONSTRAINT "services_includes_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "services" ADD CONSTRAINT "services_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "services_locales" ADD CONSTRAINT "services_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "parts_fitments" ADD CONSTRAINT "parts_fitments_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."parts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "parts" ADD CONSTRAINT "parts_diagram_id_media_id_fk" FOREIGN KEY ("diagram_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "parts" ADD CONSTRAINT "parts_donor_vehicle_id_vehicles_id_fk" FOREIGN KEY ("donor_vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "parts_locales" ADD CONSTRAINT "parts_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."parts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "parts_rels" ADD CONSTRAINT "parts_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."parts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "parts_rels" ADD CONSTRAINT "parts_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_parts_v_version_fitments" ADD CONSTRAINT "_parts_v_version_fitments_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_parts_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_parts_v" ADD CONSTRAINT "_parts_v_parent_id_parts_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."parts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_parts_v" ADD CONSTRAINT "_parts_v_version_diagram_id_media_id_fk" FOREIGN KEY ("version_diagram_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_parts_v" ADD CONSTRAINT "_parts_v_version_donor_vehicle_id_vehicles_id_fk" FOREIGN KEY ("version_donor_vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_parts_v_locales" ADD CONSTRAINT "_parts_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_parts_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_parts_v_rels" ADD CONSTRAINT "_parts_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_parts_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_parts_v_rels" ADD CONSTRAINT "_parts_v_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "vehicles_locales" ADD CONSTRAINT "vehicles_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."vehicles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "vehicles_rels" ADD CONSTRAINT "vehicles_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."vehicles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "vehicles_rels" ADD CONSTRAINT "vehicles_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "bookings" ADD CONSTRAINT "bookings_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "leads" ADD CONSTRAINT "leads_assigned_to_id_users_id_fk" FOREIGN KEY ("assigned_to_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "leads" ADD CONSTRAINT "leads_part_id_parts_id_fk" FOREIGN KEY ("part_id") REFERENCES "public"."parts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "leads" ADD CONSTRAINT "leads_vehicle_ref_id_vehicles_id_fk" FOREIGN KEY ("vehicle_ref_id") REFERENCES "public"."vehicles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "media_locales" ADD CONSTRAINT "media_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users_roles" ADD CONSTRAINT "users_roles_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_services_fk" FOREIGN KEY ("services_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parts_fk" FOREIGN KEY ("parts_id") REFERENCES "public"."parts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_vehicles_fk" FOREIGN KEY ("vehicles_id") REFERENCES "public"."vehicles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_bookings_fk" FOREIGN KEY ("bookings_id") REFERENCES "public"."bookings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_leads_fk" FOREIGN KEY ("leads_id") REFERENCES "public"."leads"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "settings_hours" ADD CONSTRAINT "settings_hours_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "settings_locales" ADD CONSTRAINT "settings_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."settings"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "services_includes_order_idx" ON "services_includes" USING btree ("_order");
  CREATE INDEX "services_includes_parent_id_idx" ON "services_includes" USING btree ("_parent_id");
  CREATE INDEX "services_includes_locale_idx" ON "services_includes" USING btree ("_locale");
  CREATE UNIQUE INDEX "services_slug_idx" ON "services" USING btree ("slug");
  CREATE INDEX "services_image_idx" ON "services" USING btree ("image_id");
  CREATE INDEX "services_updated_at_idx" ON "services" USING btree ("updated_at");
  CREATE INDEX "services_created_at_idx" ON "services" USING btree ("created_at");
  CREATE UNIQUE INDEX "services_locales_locale_parent_id_unique" ON "services_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "services_locales_parent_id_idx" ON "services_locales" USING btree ("_parent_id");
  CREATE INDEX "parts_fitments_order_idx" ON "parts_fitments" USING btree ("_order");
  CREATE INDEX "parts_fitments_parent_id_idx" ON "parts_fitments" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "parts_sku_idx" ON "parts" USING btree ("sku");
  CREATE INDEX "parts_status_idx" ON "parts" USING btree ("status");
  CREATE INDEX "parts_make_idx" ON "parts" USING btree ("make");
  CREATE INDEX "parts_model_idx" ON "parts" USING btree ("model");
  CREATE INDEX "parts_oem_number_idx" ON "parts" USING btree ("oem_number");
  CREATE INDEX "parts_diagram_idx" ON "parts" USING btree ("diagram_id");
  CREATE INDEX "parts_donor_vehicle_idx" ON "parts" USING btree ("donor_vehicle_id");
  CREATE INDEX "parts_updated_at_idx" ON "parts" USING btree ("updated_at");
  CREATE INDEX "parts_created_at_idx" ON "parts" USING btree ("created_at");
  CREATE UNIQUE INDEX "parts_locales_locale_parent_id_unique" ON "parts_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "parts_locales_parent_id_idx" ON "parts_locales" USING btree ("_parent_id");
  CREATE INDEX "parts_rels_order_idx" ON "parts_rels" USING btree ("order");
  CREATE INDEX "parts_rels_parent_idx" ON "parts_rels" USING btree ("parent_id");
  CREATE INDEX "parts_rels_path_idx" ON "parts_rels" USING btree ("path");
  CREATE INDEX "parts_rels_media_id_idx" ON "parts_rels" USING btree ("media_id");
  CREATE INDEX "_parts_v_version_fitments_order_idx" ON "_parts_v_version_fitments" USING btree ("_order");
  CREATE INDEX "_parts_v_version_fitments_parent_id_idx" ON "_parts_v_version_fitments" USING btree ("_parent_id");
  CREATE INDEX "_parts_v_parent_idx" ON "_parts_v" USING btree ("parent_id");
  CREATE INDEX "_parts_v_version_version_sku_idx" ON "_parts_v" USING btree ("version_sku");
  CREATE INDEX "_parts_v_version_version_status_idx" ON "_parts_v" USING btree ("version_status");
  CREATE INDEX "_parts_v_version_version_make_idx" ON "_parts_v" USING btree ("version_make");
  CREATE INDEX "_parts_v_version_version_model_idx" ON "_parts_v" USING btree ("version_model");
  CREATE INDEX "_parts_v_version_version_oem_number_idx" ON "_parts_v" USING btree ("version_oem_number");
  CREATE INDEX "_parts_v_version_version_diagram_idx" ON "_parts_v" USING btree ("version_diagram_id");
  CREATE INDEX "_parts_v_version_version_donor_vehicle_idx" ON "_parts_v" USING btree ("version_donor_vehicle_id");
  CREATE INDEX "_parts_v_version_version_updated_at_idx" ON "_parts_v" USING btree ("version_updated_at");
  CREATE INDEX "_parts_v_version_version_created_at_idx" ON "_parts_v" USING btree ("version_created_at");
  CREATE INDEX "_parts_v_created_at_idx" ON "_parts_v" USING btree ("created_at");
  CREATE INDEX "_parts_v_updated_at_idx" ON "_parts_v" USING btree ("updated_at");
  CREATE UNIQUE INDEX "_parts_v_locales_locale_parent_id_unique" ON "_parts_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_parts_v_locales_parent_id_idx" ON "_parts_v_locales" USING btree ("_parent_id");
  CREATE INDEX "_parts_v_rels_order_idx" ON "_parts_v_rels" USING btree ("order");
  CREATE INDEX "_parts_v_rels_parent_idx" ON "_parts_v_rels" USING btree ("parent_id");
  CREATE INDEX "_parts_v_rels_path_idx" ON "_parts_v_rels" USING btree ("path");
  CREATE INDEX "_parts_v_rels_media_id_idx" ON "_parts_v_rels" USING btree ("media_id");
  CREATE UNIQUE INDEX "vehicles_vin_idx" ON "vehicles" USING btree ("vin");
  CREATE INDEX "vehicles_updated_at_idx" ON "vehicles" USING btree ("updated_at");
  CREATE INDEX "vehicles_created_at_idx" ON "vehicles" USING btree ("created_at");
  CREATE UNIQUE INDEX "vehicles_locales_locale_parent_id_unique" ON "vehicles_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "vehicles_locales_parent_id_idx" ON "vehicles_locales" USING btree ("_parent_id");
  CREATE INDEX "vehicles_rels_order_idx" ON "vehicles_rels" USING btree ("order");
  CREATE INDEX "vehicles_rels_parent_idx" ON "vehicles_rels" USING btree ("parent_id");
  CREATE INDEX "vehicles_rels_path_idx" ON "vehicles_rels" USING btree ("path");
  CREATE INDEX "vehicles_rels_media_id_idx" ON "vehicles_rels" USING btree ("media_id");
  CREATE INDEX "bookings_status_idx" ON "bookings" USING btree ("status");
  CREATE INDEX "bookings_service_idx" ON "bookings" USING btree ("service_id");
  CREATE INDEX "bookings_updated_at_idx" ON "bookings" USING btree ("updated_at");
  CREATE INDEX "bookings_created_at_idx" ON "bookings" USING btree ("created_at");
  CREATE INDEX "leads_status_idx" ON "leads" USING btree ("status");
  CREATE INDEX "leads_assigned_to_idx" ON "leads" USING btree ("assigned_to_id");
  CREATE INDEX "leads_part_idx" ON "leads" USING btree ("part_id");
  CREATE INDEX "leads_vehicle_ref_idx" ON "leads" USING btree ("vehicle_ref_id");
  CREATE INDEX "leads_updated_at_idx" ON "leads" USING btree ("updated_at");
  CREATE INDEX "leads_created_at_idx" ON "leads" USING btree ("created_at");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE INDEX "media_sizes_thumb_sizes_thumb_filename_idx" ON "media" USING btree ("sizes_thumb_filename");
  CREATE INDEX "media_sizes_card_sizes_card_filename_idx" ON "media" USING btree ("sizes_card_filename");
  CREATE INDEX "media_sizes_hero_sizes_hero_filename_idx" ON "media" USING btree ("sizes_hero_filename");
  CREATE UNIQUE INDEX "media_locales_locale_parent_id_unique" ON "media_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "media_locales_parent_id_idx" ON "media_locales" USING btree ("_parent_id");
  CREATE INDEX "users_roles_order_idx" ON "users_roles" USING btree ("order");
  CREATE INDEX "users_roles_parent_idx" ON "users_roles" USING btree ("parent_id");
  CREATE INDEX "users_sessions_order_idx" ON "users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "users_sessions" USING btree ("_parent_id");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_services_id_idx" ON "payload_locked_documents_rels" USING btree ("services_id");
  CREATE INDEX "payload_locked_documents_rels_parts_id_idx" ON "payload_locked_documents_rels" USING btree ("parts_id");
  CREATE INDEX "payload_locked_documents_rels_vehicles_id_idx" ON "payload_locked_documents_rels" USING btree ("vehicles_id");
  CREATE INDEX "payload_locked_documents_rels_bookings_id_idx" ON "payload_locked_documents_rels" USING btree ("bookings_id");
  CREATE INDEX "payload_locked_documents_rels_leads_id_idx" ON "payload_locked_documents_rels" USING btree ("leads_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");
  CREATE INDEX "settings_hours_order_idx" ON "settings_hours" USING btree ("_order");
  CREATE INDEX "settings_hours_parent_id_idx" ON "settings_hours" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "settings_locales_locale_parent_id_unique" ON "settings_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "settings_locales_parent_id_idx" ON "settings_locales" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "services_includes" CASCADE;
  DROP TABLE "services" CASCADE;
  DROP TABLE "services_locales" CASCADE;
  DROP TABLE "parts_fitments" CASCADE;
  DROP TABLE "parts" CASCADE;
  DROP TABLE "parts_locales" CASCADE;
  DROP TABLE "parts_rels" CASCADE;
  DROP TABLE "_parts_v_version_fitments" CASCADE;
  DROP TABLE "_parts_v" CASCADE;
  DROP TABLE "_parts_v_locales" CASCADE;
  DROP TABLE "_parts_v_rels" CASCADE;
  DROP TABLE "vehicles" CASCADE;
  DROP TABLE "vehicles_locales" CASCADE;
  DROP TABLE "vehicles_rels" CASCADE;
  DROP TABLE "bookings" CASCADE;
  DROP TABLE "leads" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "media_locales" CASCADE;
  DROP TABLE "users_roles" CASCADE;
  DROP TABLE "users_sessions" CASCADE;
  DROP TABLE "users" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "settings_hours" CASCADE;
  DROP TABLE "settings" CASCADE;
  DROP TABLE "settings_locales" CASCADE;
  DROP TYPE "public"."_locales";
  DROP TYPE "public"."enum_parts_status";
  DROP TYPE "public"."enum_parts_condition";
  DROP TYPE "public"."enum__parts_v_version_status";
  DROP TYPE "public"."enum__parts_v_version_condition";
  DROP TYPE "public"."enum_vehicles_status";
  DROP TYPE "public"."enum_bookings_status";
  DROP TYPE "public"."enum_leads_type";
  DROP TYPE "public"."enum_leads_status";
  DROP TYPE "public"."enum_users_roles";`)
}
