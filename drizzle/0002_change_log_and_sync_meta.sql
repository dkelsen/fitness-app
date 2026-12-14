CREATE TABLE "change_log" (
	"seq" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "change_log_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"change_id" uuid NOT NULL,
	"device_id" uuid NOT NULL,
	"record_type" text NOT NULL,
	"record_id" uuid NOT NULL,
	"field" text NOT NULL,
	"value" jsonb,
	"clock" text NOT NULL,
	CONSTRAINT "change_log_change_id_unique" UNIQUE("change_id")
);
--> statement-breakpoint
CREATE TABLE "sync_meta" (
	"id" boolean PRIMARY KEY DEFAULT true NOT NULL,
	"restore_number" integer DEFAULT 0 NOT NULL,
	"change_log_id" uuid DEFAULT gen_random_uuid() NOT NULL,
	CONSTRAINT "sync_meta_one_row" CHECK ("sync_meta"."id")
);
