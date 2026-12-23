ALTER TABLE "leads" ADD COLUMN "send_id" uuid;--> statement-breakpoint
ALTER TABLE "leads" ADD COLUMN "notify_started_at" timestamp with time zone;--> statement-breakpoint
CREATE UNIQUE INDEX "leads_send_id_idx" ON "leads" USING btree ("send_id");