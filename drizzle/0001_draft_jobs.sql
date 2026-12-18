ALTER TABLE "projects" ADD COLUMN "draft_job_started_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "draft_job_error" text;