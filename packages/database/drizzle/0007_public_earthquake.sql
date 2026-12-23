CREATE TABLE "finance_accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"code" varchar(30) NOT NULL,
	"name" varchar(150) NOT NULL,
	"type" varchar(20) NOT NULL,
	"parent_id" uuid,
	"is_cash" boolean DEFAULT false NOT NULL,
	"is_system" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"opening_balance" numeric(14, 2) DEFAULT '0' NOT NULL,
	"opening_date" date,
	"description" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "finance_accounts_tenant_id_code_unique" UNIQUE("tenant_id","code"),
	CONSTRAINT "finance_accounts_tenant_id_id_unique" UNIQUE("tenant_id","id"),
	CONSTRAINT "finance_accounts_opening_balance_non_negative" CHECK ("finance_accounts"."opening_balance" >= 0)
);
--> statement-breakpoint
CREATE TABLE "finance_bank_accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"bank_name" varchar(150) NOT NULL,
	"account_name" varchar(150) NOT NULL,
	"account_number_last4" varchar(4) NOT NULL,
	"branch" varchar(150),
	"ifsc" varchar(20),
	"opening_balance" numeric(14, 2) DEFAULT '0' NOT NULL,
	"opening_date" date,
	"account_id" uuid NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_by" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "finance_bank_accounts_tenant_id_account_id_unique" UNIQUE("tenant_id","account_id"),
	CONSTRAINT "finance_bank_accounts_tenant_id_id_unique" UNIQUE("tenant_id","id"),
	CONSTRAINT "finance_bank_accounts_opening_balance_non_negative" CHECK ("finance_bank_accounts"."opening_balance" >= 0)
);
--> statement-breakpoint
CREATE TABLE "finance_bank_reconciliations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"bank_account_id" uuid NOT NULL,
	"statement_date" date NOT NULL,
	"statement_balance" numeric(14, 2) NOT NULL,
	"book_balance" numeric(14, 2) NOT NULL,
	"difference" numeric(14, 2) NOT NULL,
	"status" varchar(20) DEFAULT 'OPEN' NOT NULL,
	"notes" text,
	"reconciled_by" uuid,
	"reconciled_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "finance_bank_reconciliations_tenant_id_bank_account_id_statement_date_unique" UNIQUE("tenant_id","bank_account_id","statement_date"),
	CONSTRAINT "finance_bank_reconciliations_statement_non_negative" CHECK ("finance_bank_reconciliations"."statement_balance" >= 0),
	CONSTRAINT "finance_bank_reconciliations_book_non_negative" CHECK ("finance_bank_reconciliations"."book_balance" >= 0)
);
--> statement-breakpoint
CREATE TABLE "finance_bank_transactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"bank_account_id" uuid NOT NULL,
	"transaction_date" date NOT NULL,
	"type" varchar(20) NOT NULL,
	"amount" numeric(14, 2) NOT NULL,
	"reference" varchar(100),
	"description" text,
	"transfer_group_id" uuid,
	"journal_id" uuid,
	"created_by" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "finance_bank_transactions_amount_positive" CHECK ("finance_bank_transactions"."amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "finance_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"kind" varchar(20) NOT NULL,
	"name" varchar(150) NOT NULL,
	"account_id" uuid,
	"is_system" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"description" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "finance_categories_tenant_id_kind_name_unique" UNIQUE("tenant_id","kind","name"),
	CONSTRAINT "finance_categories_tenant_id_id_unique" UNIQUE("tenant_id","id")
);
--> statement-breakpoint
CREATE TABLE "finance_expenses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"amount" numeric(14, 2) NOT NULL,
	"expense_date" date NOT NULL,
	"payment_mode" varchar(30) NOT NULL,
	"bank_account_id" uuid,
	"vendor_name" varchar(150),
	"invoice_number" varchar(100),
	"description" text,
	"receipt_key" text,
	"approval_status" varchar(20) DEFAULT 'PENDING' NOT NULL,
	"approved_by" uuid,
	"approved_at" timestamp,
	"status" varchar(20) DEFAULT 'DRAFT' NOT NULL,
	"journal_id" uuid,
	"created_by" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "finance_expenses_tenant_id_invoice_number_unique" UNIQUE("tenant_id","invoice_number"),
	CONSTRAINT "finance_expenses_amount_positive" CHECK ("finance_expenses"."amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "finance_income" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"amount" numeric(14, 2) NOT NULL,
	"income_date" date NOT NULL,
	"payment_mode" varchar(30) NOT NULL,
	"bank_account_id" uuid,
	"reference_number" varchar(100),
	"description" text,
	"receipt_key" text,
	"status" varchar(20) DEFAULT 'POSTED' NOT NULL,
	"journal_id" uuid,
	"created_by" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "finance_income_tenant_id_reference_number_unique" UNIQUE("tenant_id","reference_number"),
	CONSTRAINT "finance_income_amount_positive" CHECK ("finance_income"."amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "finance_journal_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"journal_id" uuid NOT NULL,
	"account_id" uuid NOT NULL,
	"debit" numeric(14, 2) DEFAULT '0' NOT NULL,
	"credit" numeric(14, 2) DEFAULT '0' NOT NULL,
	"description" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "finance_journal_lines_non_negative" CHECK ("finance_journal_lines"."debit" >= 0 and "finance_journal_lines"."credit" >= 0),
	CONSTRAINT "finance_journal_lines_single_sided" CHECK (("finance_journal_lines"."debit" > 0) <> ("finance_journal_lines"."credit" > 0))
);
--> statement-breakpoint
CREATE TABLE "finance_journals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"voucher_number" varchar(50) NOT NULL,
	"voucher_type" varchar(20) NOT NULL,
	"entry_date" date NOT NULL,
	"narration" text,
	"reference_type" varchar(30),
	"reference_id" uuid,
	"status" varchar(20) DEFAULT 'DRAFT' NOT NULL,
	"reversal_of_id" uuid,
	"total_debit" numeric(14, 2) DEFAULT '0' NOT NULL,
	"total_credit" numeric(14, 2) DEFAULT '0' NOT NULL,
	"posted_by" uuid,
	"posted_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "finance_journals_tenant_id_voucher_number_unique" UNIQUE("tenant_id","voucher_number"),
	CONSTRAINT "finance_journals_tenant_id_reference_type_reference_id_unique" UNIQUE("tenant_id","reference_type","reference_id"),
	CONSTRAINT "finance_journals_tenant_id_id_unique" UNIQUE("tenant_id","id"),
	CONSTRAINT "finance_journals_totals_non_negative" CHECK ("finance_journals"."total_debit" >= 0 and "finance_journals"."total_credit" >= 0),
	CONSTRAINT "finance_journals_posted_balanced" CHECK ("finance_journals"."status" <> 'POSTED' or "finance_journals"."total_debit" = "finance_journals"."total_credit"),
	CONSTRAINT "finance_journals_reversal_not_self" CHECK ("finance_journals"."reversal_of_id" is null or "finance_journals"."reversal_of_id" <> "finance_journals"."id"),
	CONSTRAINT "finance_journals_status_valid" CHECK ("finance_journals"."status" in ('DRAFT', 'POSTED', 'REVERSED')),
	CONSTRAINT "finance_journals_posted_metadata_required" CHECK ("finance_journals"."status" = 'DRAFT' or ("finance_journals"."posted_by" is not null and "finance_journals"."posted_at" is not null))
);
--> statement-breakpoint
ALTER TABLE "finance_accounts" ADD CONSTRAINT "finance_accounts_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_accounts" ADD CONSTRAINT "finance_accounts_tenant_parent_fk" FOREIGN KEY ("tenant_id","parent_id") REFERENCES "public"."finance_accounts"("tenant_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_bank_accounts" ADD CONSTRAINT "finance_bank_accounts_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_bank_accounts" ADD CONSTRAINT "finance_bank_accounts_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_bank_accounts" ADD CONSTRAINT "finance_bank_accounts_tenant_account_fk" FOREIGN KEY ("tenant_id","account_id") REFERENCES "public"."finance_accounts"("tenant_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_bank_reconciliations" ADD CONSTRAINT "finance_bank_reconciliations_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_bank_reconciliations" ADD CONSTRAINT "finance_bank_reconciliations_reconciled_by_users_id_fk" FOREIGN KEY ("reconciled_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_bank_reconciliations" ADD CONSTRAINT "finance_bank_reconciliations_tenant_account_fk" FOREIGN KEY ("tenant_id","bank_account_id") REFERENCES "public"."finance_bank_accounts"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_bank_transactions" ADD CONSTRAINT "finance_bank_transactions_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_bank_transactions" ADD CONSTRAINT "finance_bank_transactions_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_bank_transactions" ADD CONSTRAINT "finance_bank_transactions_tenant_account_fk" FOREIGN KEY ("tenant_id","bank_account_id") REFERENCES "public"."finance_bank_accounts"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_bank_transactions" ADD CONSTRAINT "finance_bank_transactions_tenant_journal_fk" FOREIGN KEY ("tenant_id","journal_id") REFERENCES "public"."finance_journals"("tenant_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_categories" ADD CONSTRAINT "finance_categories_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_categories" ADD CONSTRAINT "finance_categories_tenant_account_fk" FOREIGN KEY ("tenant_id","account_id") REFERENCES "public"."finance_accounts"("tenant_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_expenses" ADD CONSTRAINT "finance_expenses_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_expenses" ADD CONSTRAINT "finance_expenses_approved_by_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_expenses" ADD CONSTRAINT "finance_expenses_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_expenses" ADD CONSTRAINT "finance_expenses_tenant_category_fk" FOREIGN KEY ("tenant_id","category_id") REFERENCES "public"."finance_categories"("tenant_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_expenses" ADD CONSTRAINT "finance_expenses_tenant_bank_account_fk" FOREIGN KEY ("tenant_id","bank_account_id") REFERENCES "public"."finance_bank_accounts"("tenant_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_expenses" ADD CONSTRAINT "finance_expenses_tenant_journal_fk" FOREIGN KEY ("tenant_id","journal_id") REFERENCES "public"."finance_journals"("tenant_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_income" ADD CONSTRAINT "finance_income_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_income" ADD CONSTRAINT "finance_income_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_income" ADD CONSTRAINT "finance_income_tenant_category_fk" FOREIGN KEY ("tenant_id","category_id") REFERENCES "public"."finance_categories"("tenant_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_income" ADD CONSTRAINT "finance_income_tenant_bank_account_fk" FOREIGN KEY ("tenant_id","bank_account_id") REFERENCES "public"."finance_bank_accounts"("tenant_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_income" ADD CONSTRAINT "finance_income_tenant_journal_fk" FOREIGN KEY ("tenant_id","journal_id") REFERENCES "public"."finance_journals"("tenant_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_journal_lines" ADD CONSTRAINT "finance_journal_lines_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_journal_lines" ADD CONSTRAINT "finance_journal_lines_tenant_journal_fk" FOREIGN KEY ("tenant_id","journal_id") REFERENCES "public"."finance_journals"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_journal_lines" ADD CONSTRAINT "finance_journal_lines_tenant_account_fk" FOREIGN KEY ("tenant_id","account_id") REFERENCES "public"."finance_accounts"("tenant_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_journals" ADD CONSTRAINT "finance_journals_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_journals" ADD CONSTRAINT "finance_journals_posted_by_users_id_fk" FOREIGN KEY ("posted_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_journals" ADD CONSTRAINT "finance_journals_tenant_reversal_fk" FOREIGN KEY ("tenant_id","reversal_of_id") REFERENCES "public"."finance_journals"("tenant_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "finance_accounts_tenant_type_idx" ON "finance_accounts" USING btree ("tenant_id","type");--> statement-breakpoint
CREATE INDEX "finance_accounts_tenant_parent_idx" ON "finance_accounts" USING btree ("tenant_id","parent_id");--> statement-breakpoint
CREATE INDEX "finance_bank_accounts_tenant_idx" ON "finance_bank_accounts" USING btree ("tenant_id","bank_name");--> statement-breakpoint
CREATE INDEX "finance_bank_reconciliations_tenant_idx" ON "finance_bank_reconciliations" USING btree ("tenant_id","bank_account_id");--> statement-breakpoint
CREATE INDEX "finance_bank_transactions_tenant_account_idx" ON "finance_bank_transactions" USING btree ("tenant_id","bank_account_id","transaction_date");--> statement-breakpoint
CREATE INDEX "finance_bank_transactions_tenant_transfer_idx" ON "finance_bank_transactions" USING btree ("tenant_id","transfer_group_id");--> statement-breakpoint
CREATE INDEX "finance_categories_tenant_kind_idx" ON "finance_categories" USING btree ("tenant_id","kind");--> statement-breakpoint
CREATE INDEX "finance_expenses_tenant_date_idx" ON "finance_expenses" USING btree ("tenant_id","expense_date");--> statement-breakpoint
CREATE INDEX "finance_expenses_tenant_category_idx" ON "finance_expenses" USING btree ("tenant_id","category_id");--> statement-breakpoint
CREATE INDEX "finance_expenses_tenant_approval_idx" ON "finance_expenses" USING btree ("tenant_id","approval_status");--> statement-breakpoint
CREATE INDEX "finance_income_tenant_date_idx" ON "finance_income" USING btree ("tenant_id","income_date");--> statement-breakpoint
CREATE INDEX "finance_income_tenant_category_idx" ON "finance_income" USING btree ("tenant_id","category_id");--> statement-breakpoint
CREATE INDEX "finance_journal_lines_tenant_journal_idx" ON "finance_journal_lines" USING btree ("tenant_id","journal_id");--> statement-breakpoint
CREATE INDEX "finance_journal_lines_tenant_account_idx" ON "finance_journal_lines" USING btree ("tenant_id","account_id");--> statement-breakpoint
CREATE UNIQUE INDEX "finance_journals_tenant_reversal_unique" ON "finance_journals" USING btree ("tenant_id","reversal_of_id") WHERE "finance_journals"."reversal_of_id" is not null;--> statement-breakpoint
CREATE INDEX "finance_journals_tenant_date_idx" ON "finance_journals" USING btree ("tenant_id","entry_date");--> statement-breakpoint
CREATE INDEX "finance_journals_tenant_type_idx" ON "finance_journals" USING btree ("tenant_id","voucher_type");--> statement-breakpoint
-- === Custom DB-level integrity (not modeled by Drizzle schema) ===

-- 1) Balance validator (single source of truth).
CREATE OR REPLACE FUNCTION "finance_validate_journal"(p_journal_id uuid)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
    v_status varchar(20);
    v_total_debit numeric(14, 2);
    v_total_credit numeric(14, 2);
    v_line_debit numeric(14, 2);
    v_line_credit numeric(14, 2);
BEGIN
    SELECT "status", "total_debit", "total_credit"
      INTO v_status, v_total_debit, v_total_credit
      FROM "finance_journals"
     WHERE "id" = p_journal_id;

    IF NOT FOUND THEN RETURN; END IF;

    IF v_status = 'DRAFT' THEN
        RAISE EXCEPTION 'Journal % cannot be committed in DRAFT status', p_journal_id;
    END IF;
    IF v_status NOT IN ('POSTED', 'REVERSED') THEN
        RAISE EXCEPTION 'Journal % has unsupported status %', p_journal_id, v_status;
    END IF;

    SELECT COALESCE(SUM("debit"), 0), COALESCE(SUM("credit"), 0)
      INTO v_line_debit, v_line_credit
      FROM "finance_journal_lines"
     WHERE "journal_id" = p_journal_id;

    IF v_line_debit <> v_line_credit THEN
        RAISE EXCEPTION 'Unbalanced journal %: debit % <> credit %',
            p_journal_id, v_line_debit, v_line_credit;
    END IF;
    IF v_total_debit <> v_line_debit OR v_total_credit <> v_line_credit THEN
        RAISE EXCEPTION 'Journal % header totals do not match its lines', p_journal_id;
    END IF;
    IF v_line_debit <= 0 THEN
        RAISE EXCEPTION 'Journal % must have a non-zero amount', p_journal_id;
    END IF;
END;
$$;--> statement-breakpoint

-- 2) Header-level deferred balance validation.
CREATE OR REPLACE FUNCTION "finance_journal_header_validate"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    PERFORM "finance_validate_journal"(NEW."id");
    RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE CONSTRAINT TRIGGER "finance_journals_balance_check"
AFTER INSERT OR UPDATE ON "finance_journals"
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION "finance_journal_header_validate"();--> statement-breakpoint

-- 3) Line-level deferred balance validation.
CREATE OR REPLACE FUNCTION "finance_journal_line_validate"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        PERFORM "finance_validate_journal"(OLD."journal_id");
        RETURN OLD;
    END IF;
    PERFORM "finance_validate_journal"(NEW."journal_id");
    RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE CONSTRAINT TRIGGER "finance_journal_lines_balance_check"
AFTER INSERT OR UPDATE OR DELETE ON "finance_journal_lines"
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION "finance_journal_line_validate"();--> statement-breakpoint

-- 4) Journals must be created DRAFT.
CREATE OR REPLACE FUNCTION "finance_guard_journal_insert"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW."status" <> 'DRAFT' THEN
        RAISE EXCEPTION 'Journals must be created in DRAFT status';
    END IF;
    RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE TRIGGER "finance_journals_insert_guard"
BEFORE INSERT ON "finance_journals"
FOR EACH ROW
EXECUTE FUNCTION "finance_guard_journal_insert"();--> statement-breakpoint

-- 5) Status transitions + complete business-field immutability.
CREATE OR REPLACE FUNCTION "finance_guard_journal_update"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW."id" <> OLD."id"
       OR NEW."tenant_id" <> OLD."tenant_id"
       OR NEW."voucher_number" <> OLD."voucher_number"
       OR NEW."voucher_type" <> OLD."voucher_type"
       OR NEW."entry_date" <> OLD."entry_date"
       OR NEW."narration" IS DISTINCT FROM OLD."narration"
       OR NEW."reference_type" IS DISTINCT FROM OLD."reference_type"
       OR NEW."reference_id" IS DISTINCT FROM OLD."reference_id"
       OR NEW."reversal_of_id" IS DISTINCT FROM OLD."reversal_of_id"
       OR NEW."total_debit" <> OLD."total_debit"
       OR NEW."total_credit" <> OLD."total_credit"
       OR NEW."created_at" <> OLD."created_at"
    THEN
        RAISE EXCEPTION 'Journal % business fields are immutable', OLD."id";
    END IF;

    IF OLD."status" <> 'DRAFT' THEN
        IF NEW."posted_by" IS DISTINCT FROM OLD."posted_by"
           OR NEW."posted_at" IS DISTINCT FROM OLD."posted_at" THEN
            RAISE EXCEPTION 'Journal % posted metadata is immutable', OLD."id";
        END IF;
    END IF;

    IF OLD."status" = 'DRAFT' THEN
        IF NEW."status" <> 'POSTED' THEN
            RAISE EXCEPTION 'Journal % can only transition DRAFT -> POSTED', OLD."id";
        END IF;
    ELSIF OLD."status" = 'POSTED' THEN
        IF NEW."status" = 'REVERSED' THEN
            IF OLD."reversal_of_id" IS NOT NULL THEN
                RAISE EXCEPTION 'A reversal journal cannot itself be reversed', OLD."id";
            END IF;
        ELSIF NEW."status" <> 'POSTED' THEN
            RAISE EXCEPTION 'Journal % cannot transition POSTED -> %', OLD."id", NEW."status";
        END IF;
    ELSIF OLD."status" = 'REVERSED' THEN
        RAISE EXCEPTION 'Journal % is REVERSED and cannot be modified', OLD."id";
    ELSE
        RAISE EXCEPTION 'Journal % has unsupported status %', OLD."id", OLD."status";
    END IF;

    RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE TRIGGER "finance_journals_update_guard"
BEFORE UPDATE ON "finance_journals"
FOR EACH ROW
EXECUTE FUNCTION "finance_guard_journal_update"();--> statement-breakpoint

-- 6) Posted/reversed journals cannot be hard-deleted.
CREATE OR REPLACE FUNCTION "finance_guard_journal_delete"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    IF OLD."status" IN ('POSTED', 'REVERSED') THEN
        RAISE EXCEPTION 'Posted journal % cannot be deleted', OLD."id";
    END IF;
    RETURN OLD;
END;
$$;--> statement-breakpoint
CREATE TRIGGER "finance_journals_delete_guard"
BEFORE DELETE ON "finance_journals"
FOR EACH ROW
EXECUTE FUNCTION "finance_guard_journal_delete"();--> statement-breakpoint

-- 7) Journal line guard: insert/update/delete only while parent is DRAFT.
CREATE OR REPLACE FUNCTION "finance_guard_journal_line_mutation"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
    v_status varchar(20);
    v_tenant uuid;
BEGIN
    IF TG_OP = 'INSERT' THEN
        SELECT "status", "tenant_id" INTO v_status, v_tenant
          FROM "finance_journals" WHERE "id" = NEW."journal_id";
        IF NOT FOUND THEN
            RAISE EXCEPTION 'Journal % does not exist', NEW."journal_id";
        END IF;
        IF v_tenant <> NEW."tenant_id" THEN
            RAISE EXCEPTION 'Journal line tenant mismatch for journal %', NEW."journal_id";
        END IF;
        IF v_status <> 'DRAFT' THEN
            RAISE EXCEPTION 'Lines can only be inserted while journal % is DRAFT', NEW."journal_id";
        END IF;
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        SELECT "status" INTO v_status
          FROM "finance_journals" WHERE "id" = OLD."journal_id";
        IF v_status IN ('POSTED', 'REVERSED') THEN
            RAISE EXCEPTION 'Lines for posted journal % are immutable', OLD."journal_id";
        END IF;
        IF NEW."journal_id" <> OLD."journal_id"
           OR NEW."tenant_id" <> OLD."tenant_id" THEN
            RAISE EXCEPTION 'Journal line journal/tenant cannot change';
        END IF;
        RETURN NEW;
    ELSE
        SELECT "status" INTO v_status
          FROM "finance_journals" WHERE "id" = OLD."journal_id";
        IF v_status IN ('POSTED', 'REVERSED') THEN
            RAISE EXCEPTION 'Lines for posted journal % are immutable', OLD."journal_id";
        END IF;
        RETURN OLD;
    END IF;
END;
$$;--> statement-breakpoint
CREATE TRIGGER "finance_journal_lines_guard"
BEFORE INSERT OR UPDATE OR DELETE ON "finance_journal_lines"
FOR EACH ROW
EXECUTE FUNCTION "finance_guard_journal_line_mutation"();--> statement-breakpoint

-- 8) Reversal consistency validator (pair-based, either direction).
CREATE OR REPLACE FUNCTION "finance_validate_reversal"(p_journal_id uuid)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
    v_status varchar(20);
    v_tenant uuid;
    v_reversal_of uuid;
    v_original_id uuid;
    v_original_status varchar(20);
    v_original_tenant uuid;
    v_reversal_id uuid;
    v_reversal_status varchar(20);
    v_reversal_count integer;
    v_mismatch integer;
BEGIN
    SELECT "status", "tenant_id", "reversal_of_id"
      INTO v_status, v_tenant, v_reversal_of
      FROM "finance_journals"
     WHERE "id" = p_journal_id;

    IF NOT FOUND THEN RETURN; END IF;

    IF v_reversal_of IS NOT NULL THEN
        IF v_status <> 'POSTED' THEN
            RAISE EXCEPTION 'Reversal journal % must be POSTED', p_journal_id;
        END IF;
        v_original_id := v_reversal_of;
        v_reversal_id := p_journal_id;
    ELSIF v_status = 'REVERSED' THEN
        v_original_id := p_journal_id;

        SELECT COUNT(*)::int INTO v_reversal_count
          FROM "finance_journals"
         WHERE "reversal_of_id" = p_journal_id
           AND "tenant_id" = v_tenant;

        IF v_reversal_count = 0 THEN
            RAISE EXCEPTION 'Journal % is REVERSED but has no reversal journal', p_journal_id;
        END IF;
        IF v_reversal_count > 1 THEN
            RAISE EXCEPTION 'Journal % has multiple reversal journals', p_journal_id;
        END IF;

        SELECT "id" INTO v_reversal_id
          FROM "finance_journals"
         WHERE "reversal_of_id" = p_journal_id
           AND "tenant_id" = v_tenant
         LIMIT 1;
    ELSE
        RETURN;
    END IF;

    SELECT "status", "tenant_id"
      INTO v_original_status, v_original_tenant
      FROM "finance_journals"
     WHERE "id" = v_original_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Reversal journal % references missing original %',
            v_reversal_id, v_original_id;
    END IF;
    IF v_original_tenant <> v_tenant THEN
        RAISE EXCEPTION 'Reversal journal % and original % belong to different tenants',
            v_reversal_id, v_original_id;
    END IF;
    IF v_original_status <> 'REVERSED' THEN
        RAISE EXCEPTION 'Original journal % must be REVERSED', v_original_id;
    END IF;

    SELECT "status" INTO v_reversal_status
      FROM "finance_journals" WHERE "id" = v_reversal_id;

    IF v_reversal_status <> 'POSTED' THEN
        RAISE EXCEPTION 'Reversal journal % must be POSTED', v_reversal_id;
    END IF;

    SELECT COUNT(*)::int INTO v_mismatch
      FROM (
            SELECT "account_id",
                   COALESCE(SUM("debit"), 0) AS debit,
                   COALESCE(SUM("credit"), 0) AS credit
              FROM "finance_journal_lines"
             WHERE "journal_id" = v_original_id
             GROUP BY "account_id"
      ) o
      FULL OUTER JOIN (
            SELECT "account_id",
                   COALESCE(SUM("debit"), 0) AS debit,
                   COALESCE(SUM("credit"), 0) AS credit
              FROM "finance_journal_lines"
             WHERE "journal_id" = v_reversal_id
             GROUP BY "account_id"
      ) r ON o."account_id" = r."account_id"
     WHERE COALESCE(o."debit", 0) <> COALESCE(r."credit", 0)
        OR COALESCE(o."credit", 0) <> COALESCE(r."debit", 0)
        OR (o."account_id" IS NULL) <> (r."account_id" IS NULL);

    IF v_mismatch > 0 THEN
        RAISE EXCEPTION 'Reversal lines for journal % do not exactly swap original % lines',
            v_reversal_id, v_original_id;
    END IF;
END;
$$;--> statement-breakpoint

-- 9) Deferred reversal validation (runs at commit).
CREATE OR REPLACE FUNCTION "finance_journal_reversal_validate"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    PERFORM "finance_validate_reversal"(NEW."id");
    RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE CONSTRAINT TRIGGER "finance_journals_reversal_check"
AFTER INSERT OR UPDATE ON "finance_journals"
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW
EXECUTE FUNCTION "finance_journal_reversal_validate"();