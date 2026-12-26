import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_ebay_accounts_environment" AS ENUM('production', 'sandbox');
  CREATE TYPE "public"."enum_ebay_accounts_status" AS ENUM('connected', 'needs-reconnect');
  CREATE TABLE "ebay_accounts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"username" varchar,
  	"ebay_user_id" varchar,
  	"environment" "enum_ebay_accounts_environment" NOT NULL,
  	"status" "enum_ebay_accounts_status" DEFAULT 'connected',
  	"refresh_token" varchar,
  	"refresh_token_expires_at" timestamp(3) with time zone,
  	"connected_at" timestamp(3) with time zone,
  	"connected_by_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "ebay_accounts_id" integer;
  ALTER TABLE "ebay_accounts" ADD CONSTRAINT "ebay_accounts_connected_by_id_users_id_fk" FOREIGN KEY ("connected_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "ebay_accounts_ebay_user_id_idx" ON "ebay_accounts" USING btree ("ebay_user_id");
  CREATE INDEX "ebay_accounts_connected_by_idx" ON "ebay_accounts" USING btree ("connected_by_id");
  CREATE INDEX "ebay_accounts_updated_at_idx" ON "ebay_accounts" USING btree ("updated_at");
  CREATE INDEX "ebay_accounts_created_at_idx" ON "ebay_accounts" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_ebay_accounts_fk" FOREIGN KEY ("ebay_accounts_id") REFERENCES "public"."ebay_accounts"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_ebay_accounts_id_idx" ON "payload_locked_documents_rels" USING btree ("ebay_accounts_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "ebay_accounts" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "ebay_accounts" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_ebay_accounts_fk";
  
  DROP INDEX "payload_locked_documents_rels_ebay_accounts_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "ebay_accounts_id";
  DROP TYPE "public"."enum_ebay_accounts_environment";
  DROP TYPE "public"."enum_ebay_accounts_status";`)
}
