ALTER TABLE "finance_bank_transactions" ADD COLUMN "reconciliation_id" uuid;--> statement-breakpoint
ALTER TABLE "finance_bank_reconciliations" ADD CONSTRAINT "finance_bank_reconciliations_tenant_id_id_unique" UNIQUE("tenant_id","id");--> statement-breakpoint
ALTER TABLE "finance_bank_transactions" ADD CONSTRAINT "finance_bank_transactions_tenant_reconciliation_fk" FOREIGN KEY ("tenant_id","reconciliation_id") REFERENCES "public"."finance_bank_reconciliations"("tenant_id","id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "finance_bank_transactions_tenant_reconciliation_idx" ON "finance_bank_transactions" USING btree ("tenant_id","reconciliation_id");--> statement-breakpoint
-- Seed the finance permissions introduced in the application constants.
-- Idempotent so it is safe on databases that already ran the seed script.
INSERT INTO "permissions" ("name","resource","action") VALUES
 ('finance:read','finance','read'),
 ('finance:create','finance','create'),
 ('finance:update','finance','update'),
 ('finance:delete','finance','delete'),
 ('finance:approve','finance','approve'),
 ('finance:manage','finance','manage')
ON CONFLICT ("name") DO NOTHING;--> statement-breakpoint
-- SCHOOL_OWNER: full finance access.
INSERT INTO "role_permissions" ("role_id","permission_id")
SELECT r."id", p."id"
FROM "roles" r
JOIN "permissions" p
  ON p."name" IN (
    'finance:read',
    'finance:create',
    'finance:update',
    'finance:delete',
    'finance:approve',
    'finance:manage'
  )
WHERE r."name" = 'SCHOOL_OWNER'
ON CONFLICT ("role_id","permission_id") DO NOTHING;--> statement-breakpoint
-- ACCOUNTANT: read + create only. Approval, posting and Finance
-- administration stay with SCHOOL_OWNER.
INSERT INTO "role_permissions" ("role_id","permission_id")
SELECT r."id", p."id"
FROM "roles" r
JOIN "permissions" p
  ON p."name" IN ('finance:read','finance:create')
WHERE r."name" = 'ACCOUNTANT'
ON CONFLICT ("role_id","permission_id") DO NOTHING;