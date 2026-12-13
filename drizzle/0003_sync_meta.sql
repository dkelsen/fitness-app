CREATE TABLE "sync_meta" (
	"id" boolean PRIMARY KEY DEFAULT true NOT NULL,
	"restore_number" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "sync_meta_one_row" CHECK ("sync_meta"."id")
);
--> statement-breakpoint
INSERT INTO "sync_meta" DEFAULT VALUES;
