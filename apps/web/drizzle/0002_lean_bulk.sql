CREATE TABLE "measurement" (
	"user_id" text NOT NULL,
	"date" date NOT NULL,
	"cm" jsonb NOT NULL,
	CONSTRAINT "measurement_user_id_date_pk" PRIMARY KEY("user_id","date")
);
--> statement-breakpoint
ALTER TABLE "profile" ADD COLUMN "low_fat_meals" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "measurement" ADD CONSTRAINT "measurement_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;