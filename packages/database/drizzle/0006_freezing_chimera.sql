CREATE TABLE "school_gallery_images" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"category" varchar(40) NOT NULL,
	"object_key" text NOT NULL,
	"content_hash" varchar(64) NOT NULL,
	"original_name" varchar(255),
	"mime_type" varchar(100) NOT NULL,
	"file_size" integer NOT NULL,
	"created_by" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "school_gallery_images_tenant_id_category_content_hash_unique" UNIQUE("tenant_id","category","content_hash")
);
--> statement-breakpoint
ALTER TABLE "tenants" ADD COLUMN "profile_image_key" text;--> statement-breakpoint
ALTER TABLE "school_gallery_images" ADD CONSTRAINT "school_gallery_images_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "school_gallery_images" ADD CONSTRAINT "school_gallery_images_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "school_gallery_images_tenant_id_category_index" ON "school_gallery_images" USING btree ("tenant_id","category");