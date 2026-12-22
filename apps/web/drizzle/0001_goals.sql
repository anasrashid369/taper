ALTER TABLE "profile" ADD COLUMN "goal" text DEFAULT 'muscle' NOT NULL;--> statement-breakpoint
ALTER TABLE "profile" ADD COLUMN "sex" text;--> statement-breakpoint
ALTER TABLE "profile" ADD COLUMN "birth_year" smallint;