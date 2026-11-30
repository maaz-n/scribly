ALTER TABLE "post" ADD COLUMN "status" text DEFAULT 'published' NOT NULL;--> statement-breakpoint
ALTER TABLE "post" ADD CONSTRAINT "post_status_check" CHECK ("status" IN ('draft', 'scheduled', 'published'));--> statement-breakpoint
ALTER TABLE "post" ADD COLUMN "scheduled_for" timestamp;--> statement-breakpoint
CREATE INDEX "post_status_scheduled_idx" ON "post" USING btree ("status","scheduled_for");
