ALTER TABLE "examinations" ADD COLUMN "class_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "examinations" ADD COLUMN "subject_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "examinations" ADD COLUMN "max_marks" numeric(6, 2) NOT NULL;--> statement-breakpoint
ALTER TABLE "examinations" ADD COLUMN "passing_marks" numeric(6, 2) NOT NULL;--> statement-breakpoint
ALTER TABLE "examinations" ADD CONSTRAINT "examinations_class_id_classes_id_fk" FOREIGN KEY ("class_id") REFERENCES "public"."classes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "examinations" ADD CONSTRAINT "examinations_subject_id_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "marks" ADD CONSTRAINT "marks_tenant_id_examination_id_student_id_unique" UNIQUE("tenant_id","examination_id","student_id");