CREATE TYPE "public"."lead_interest" AS ENUM('built', 'seen', 'both', 'unsure');--> statement-breakpoint
CREATE TYPE "public"."lead_status" AS ENUM('new', 'contacted', 'closed', 'spam');--> statement-breakpoint
CREATE TABLE "leads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"edition" varchar(8) NOT NULL,
	"locale" varchar(2) NOT NULL,
	"market" varchar(2) NOT NULL,
	"name" varchar(80) NOT NULL,
	"email" varchar(254),
	"phone" varchar(16),
	"company" varchar(120),
	"interest" "lead_interest" NOT NULL,
	"message" text NOT NULL,
	"page" varchar(200),
	"ip_hash" varchar(64),
	"status" "lead_status" DEFAULT 'new' NOT NULL,
	"notified_at" timestamp with time zone
);
--> statement-breakpoint
CREATE INDEX "leads_created_at_idx" ON "leads" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "leads_ip_hash_created_at_idx" ON "leads" USING btree ("ip_hash","created_at");