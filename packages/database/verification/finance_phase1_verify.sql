-- Finance Phase 1 integrity verification.
-- Run AFTER applying 0007_public_earthquake.sql and
-- 0008_moaning_talos.sql, from the repository root:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f packages/database/verification/finance_phase1_verify.sql
--
-- The whole file runs in one transaction and ends with ROLLBACK, so no
-- fixture data persists. Each expected failure is caught by a PL/pgSQL
-- assertion helper; the enclosing SAVEPOINT isolates fixture cleanup.

BEGIN;
SET CONSTRAINTS ALL DEFERRED;

-- ---------------------------------------------------------------
-- Disposable fixtures (validated against tenants/users schema)
-- ---------------------------------------------------------------
INSERT INTO tenants (id, school_name, slug, email, is_active) VALUES
 ('aaaaaaaa-0000-0000-0000-000000000001','Finance Test A','finance-test-a','finance-a@test.local',true),
 ('aaaaaaaa-0000-0000-0000-000000000002','Finance Test B','finance-test-b','finance-b@test.local',true);

INSERT INTO users (id, tenant_id, name, email, password_hash, is_active)
VALUES ('bbbbbbbb-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001',
        'Finance Tester','finance-tester@test.local','x',true);

INSERT INTO finance_accounts (id, tenant_id, code, name, type) VALUES
 ('cccccccc-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','T-1000','Test Cash','ASSET'),
 ('cccccccc-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000001','T-4010','Test Income','INCOME');

-- ---------------------------------------------------------------
-- Assertion helpers
-- ---------------------------------------------------------------
CREATE OR REPLACE FUNCTION pg_temp.expect_error(
    p_label text, p_sql text, p_pattern text
) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
    BEGIN
        EXECUTE p_sql;
        RAISE EXCEPTION 'TEST FAILED [%]: expected an error but the statement succeeded', p_label;
    EXCEPTION WHEN OTHERS THEN
        IF SQLERRM LIKE 'TEST FAILED [%' THEN
            RAISE;
        END IF;
        IF SQLERRM ILIKE p_pattern THEN
            RAISE NOTICE 'PASS [%]: %', p_label, SQLERRM;
        ELSE
            RAISE EXCEPTION 'TEST FAILED [%]: unexpected error: %', p_label, SQLERRM;
        END IF;
    END;
END; $$;

CREATE OR REPLACE FUNCTION pg_temp.expect_success(
    p_label text, p_sql text
) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
    BEGIN
        EXECUTE p_sql;
        RAISE NOTICE 'PASS [%]', p_label;
    EXCEPTION WHEN OTHERS THEN
        RAISE EXCEPTION 'TEST FAILED [%]: unexpected error: %', p_label, SQLERRM;
    END;
END; $$;

-- Creates DRAFT header -> balanced lines -> POSTED (metadata set).
CREATE OR REPLACE FUNCTION pg_temp.mk_posted(
    p_journal uuid, p_tenant uuid, p_voucher text, p_user uuid,
    p_cash uuid, p_income uuid, p_amount numeric
) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO finance_journals
      (id,tenant_id,voucher_number,voucher_type,entry_date,status,total_debit,total_credit)
    VALUES (p_journal,p_tenant,p_voucher,'JOURNAL',CURRENT_DATE,'DRAFT',p_amount,p_amount);
    INSERT INTO finance_journal_lines (tenant_id,journal_id,account_id,debit,credit) VALUES
      (p_tenant,p_journal,p_cash,p_amount,0),
      (p_tenant,p_journal,p_income,0,p_amount);
    UPDATE finance_journals SET status='POSTED',posted_by=p_user,posted_at=now() WHERE id=p_journal;
END; $$;

-- Creates DRAFT reversal -> lines (swapped or not) -> POSTED.
CREATE OR REPLACE FUNCTION pg_temp.mk_reversal(
    p_reversal uuid, p_original uuid, p_tenant uuid, p_voucher text, p_user uuid,
    p_cash uuid, p_income uuid, p_amount numeric, p_swap boolean
) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO finance_journals
      (id,tenant_id,voucher_number,voucher_type,entry_date,status,total_debit,total_credit,reversal_of_id)
    VALUES (p_reversal,p_tenant,p_voucher,'JOURNAL',CURRENT_DATE,'DRAFT',p_amount,p_amount,p_original);
    IF p_swap THEN
        INSERT INTO finance_journal_lines (tenant_id,journal_id,account_id,debit,credit) VALUES
          (p_tenant,p_reversal,p_cash,0,p_amount),
          (p_tenant,p_reversal,p_income,p_amount,0);
    ELSE
        INSERT INTO finance_journal_lines (tenant_id,journal_id,account_id,debit,credit) VALUES
          (p_tenant,p_reversal,p_cash,p_amount,0),
          (p_tenant,p_reversal,p_income,0,p_amount);
    END IF;
    UPDATE finance_journals SET status='POSTED',posted_by=p_user,posted_at=now() WHERE id=p_reversal;
END; $$;

-- ===============================================================
-- 1. Valid posting — EXPECT PASS
-- ===============================================================
SAVEPOINT t1;
SELECT pg_temp.expect_success('1a valid posting create',
 $sql$SELECT pg_temp.mk_posted('dddddddd-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','T1','bbbbbbbb-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000002',100)$sql$);
SELECT pg_temp.expect_success('1b valid posting balance', 'SET CONSTRAINTS ALL IMMEDIATE');
ROLLBACK TO SAVEPOINT t1; SET CONSTRAINTS ALL DEFERRED;

-- ===============================================================
-- 2. Unbalanced journal — EXPECT FAIL (Unbalanced journal)
-- ===============================================================
SAVEPOINT t2;
SELECT pg_temp.expect_success('2a unbalanced header',
 $sql$INSERT INTO finance_journals (id,tenant_id,voucher_number,voucher_type,entry_date,status,total_debit,total_credit)
 VALUES ('dddddddd-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000001','T2','JOURNAL',CURRENT_DATE,'DRAFT',150,150)$sql$);
SELECT pg_temp.expect_success('2b unbalanced lines',
 $sql$INSERT INTO finance_journal_lines (tenant_id,journal_id,account_id,debit,credit) VALUES
 ('aaaaaaaa-0000-0000-0000-000000000001','dddddddd-0000-0000-0000-000000000002','cccccccc-0000-0000-0000-000000000001',100,0),
 ('aaaaaaaa-0000-0000-0000-000000000001','dddddddd-0000-0000-0000-000000000002','cccccccc-0000-0000-0000-000000000002',50,0)$sql$);
SELECT pg_temp.expect_success('2c unbalanced post',
 $sql$UPDATE finance_journals SET status='POSTED',posted_by='bbbbbbbb-0000-0000-0000-000000000001',posted_at=now()
 WHERE id='dddddddd-0000-0000-0000-000000000002'$sql$);
SELECT pg_temp.expect_error('2d unbalanced rejection', 'SET CONSTRAINTS ALL IMMEDIATE', '%Unbalanced journal%');
ROLLBACK TO SAVEPOINT t2; SET CONSTRAINTS ALL DEFERRED;

-- ===============================================================
-- 3. Insert line into POSTED journal — EXPECT FAIL
-- ===============================================================
SAVEPOINT t3;
SELECT pg_temp.expect_success('3a setup posted',
 $sql$SELECT pg_temp.mk_posted('dddddddd-0000-0000-0000-000000000003','aaaaaaaa-0000-0000-0000-000000000001','T3','bbbbbbbb-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000002',100)$sql$);
SELECT pg_temp.expect_success('3b validate posted', 'SET CONSTRAINTS ALL IMMEDIATE');
SELECT pg_temp.expect_error('3c posted line insert rejected',
 $sql$INSERT INTO finance_journal_lines (tenant_id,journal_id,account_id,debit,credit)
 VALUES ('aaaaaaaa-0000-0000-0000-000000000001','dddddddd-0000-0000-0000-000000000003','cccccccc-0000-0000-0000-000000000001',1,0)$sql$,
 '%Lines can only be inserted while journal%');
ROLLBACK TO SAVEPOINT t3; SET CONSTRAINTS ALL DEFERRED;

-- ===============================================================
-- 4a. Update line of POSTED journal — EXPECT FAIL
-- ===============================================================
SAVEPOINT t4a;
SELECT pg_temp.expect_success('4a setup posted',
 $sql$SELECT pg_temp.mk_posted('dddddddd-0000-0000-0000-000000000004','aaaaaaaa-0000-0000-0000-000000000001','T4A','bbbbbbbb-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000002',100)$sql$);
SELECT pg_temp.expect_success('4a validate posted', 'SET CONSTRAINTS ALL IMMEDIATE');
SELECT pg_temp.expect_error('4a posted line update rejected',
 $sql$UPDATE finance_journal_lines SET debit=1
 WHERE journal_id='dddddddd-0000-0000-0000-000000000004' AND account_id='cccccccc-0000-0000-0000-000000000001'$sql$,
 '%Lines for posted journal%are immutable%');
ROLLBACK TO SAVEPOINT t4a; SET CONSTRAINTS ALL DEFERRED;

-- ===============================================================
-- 4b. Delete line of POSTED journal — EXPECT FAIL
-- ===============================================================
SAVEPOINT t4b;
SELECT pg_temp.expect_success('4b setup posted',
 $sql$SELECT pg_temp.mk_posted('dddddddd-0000-0000-0000-000000000005','aaaaaaaa-0000-0000-0000-000000000001','T4B','bbbbbbbb-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000002',100)$sql$);
SELECT pg_temp.expect_success('4b validate posted', 'SET CONSTRAINTS ALL IMMEDIATE');
SELECT pg_temp.expect_error('4b posted line delete rejected',
 $sql$DELETE FROM finance_journal_lines
 WHERE journal_id='dddddddd-0000-0000-0000-000000000005' AND account_id='cccccccc-0000-0000-0000-000000000001'$sql$,
 '%Lines for posted journal%are immutable%');
ROLLBACK TO SAVEPOINT t4b; SET CONSTRAINTS ALL DEFERRED;

-- ===============================================================
-- 5. POSTED -> DRAFT — EXPECT FAIL
-- ===============================================================
SAVEPOINT t5;
SELECT pg_temp.expect_success('5 setup posted',
 $sql$SELECT pg_temp.mk_posted('dddddddd-0000-0000-0000-000000000006','aaaaaaaa-0000-0000-0000-000000000001','T5','bbbbbbbb-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000002',100)$sql$);
SELECT pg_temp.expect_success('5 validate posted', 'SET CONSTRAINTS ALL IMMEDIATE');
SET CONSTRAINTS ALL DEFERRED;
SELECT pg_temp.expect_error('5 POSTED->DRAFT rejected',
 $sql$UPDATE finance_journals SET status='DRAFT' WHERE id='dddddddd-0000-0000-0000-000000000006'$sql$,
 '%cannot transition POSTED%');
ROLLBACK TO SAVEPOINT t5; SET CONSTRAINTS ALL DEFERRED;

-- ===============================================================
-- 6. Valid reversal — EXPECT PASS
-- ===============================================================
SAVEPOINT t6;
SELECT pg_temp.expect_success('6a original create',
 $sql$SELECT pg_temp.mk_posted('dddddddd-0000-0000-0000-000000000007','aaaaaaaa-0000-0000-0000-000000000001','T6','bbbbbbbb-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000002',100)$sql$);
SELECT pg_temp.expect_success('6b original balance', 'SET CONSTRAINTS ALL IMMEDIATE');
SET CONSTRAINTS ALL DEFERRED;
SELECT pg_temp.expect_success('6c reversal create+post',
 $sql$SELECT pg_temp.mk_reversal('eeeeeeee-0000-0000-0000-000000000001','dddddddd-0000-0000-0000-000000000007','aaaaaaaa-0000-0000-0000-000000000001','T6R','bbbbbbbb-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000002',100,true)$sql$);
SELECT pg_temp.expect_success('6d mark original REVERSED',
 $sql$UPDATE finance_journals SET status='REVERSED',updated_at=now() WHERE id='dddddddd-0000-0000-0000-000000000007'$sql$);
SELECT pg_temp.expect_success('6e valid reversal validation', 'SET CONSTRAINTS ALL IMMEDIATE');
ROLLBACK TO SAVEPOINT t6; SET CONSTRAINTS ALL DEFERRED;

-- ===============================================================
-- 7. REVERSED without reversal — EXPECT FAIL
-- ===============================================================
SAVEPOINT t7;
SELECT pg_temp.expect_success('7a original create',
 $sql$SELECT pg_temp.mk_posted('dddddddd-0000-0000-0000-000000000008','aaaaaaaa-0000-0000-0000-000000000001','T7','bbbbbbbb-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000002',100)$sql$);
SELECT pg_temp.expect_success('7b original balance', 'SET CONSTRAINTS ALL IMMEDIATE');
SET CONSTRAINTS ALL DEFERRED;
SELECT pg_temp.expect_success('7c mark REVERSED',
 $sql$UPDATE finance_journals SET status='REVERSED',updated_at=now() WHERE id='dddddddd-0000-0000-0000-000000000008'$sql$);
SELECT pg_temp.expect_error('7d REVERSED without reversal rejected',
 'SET CONSTRAINTS ALL IMMEDIATE', '%is REVERSED but has no reversal journal%');
ROLLBACK TO SAVEPOINT t7; SET CONSTRAINTS ALL DEFERRED;

-- ===============================================================
-- 8. Cross-tenant reversal — EXPECT FAIL (composite FK)
-- ===============================================================
SAVEPOINT t8;
SELECT pg_temp.expect_success('8a original create',
 $sql$SELECT pg_temp.mk_posted('dddddddd-0000-0000-0000-000000000009','aaaaaaaa-0000-0000-0000-000000000001','T8','bbbbbbbb-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000002',100)$sql$);
SELECT pg_temp.expect_success('8b original balance', 'SET CONSTRAINTS ALL IMMEDIATE');
SET CONSTRAINTS ALL DEFERRED;
SELECT pg_temp.expect_error('8c cross-tenant reversal rejected',
 $sql$INSERT INTO finance_journals (id,tenant_id,voucher_number,voucher_type,entry_date,status,total_debit,total_credit,reversal_of_id)
 VALUES ('eeeeeeee-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000002','T8R','JOURNAL',CURRENT_DATE,'DRAFT',100,100,'dddddddd-0000-0000-0000-000000000009')$sql$,
 '%finance_journals_tenant_reversal_fk%');
ROLLBACK TO SAVEPOINT t8; SET CONSTRAINTS ALL DEFERRED;

-- ===============================================================
-- 9. Duplicate reversal — EXPECT FAIL (unique index)
-- ===============================================================
SAVEPOINT t9;
SELECT pg_temp.expect_success('9a original create',
 $sql$SELECT pg_temp.mk_posted('dddddddd-0000-0000-0000-000000000010','aaaaaaaa-0000-0000-0000-000000000001','T9','bbbbbbbb-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000002',100)$sql$);
SELECT pg_temp.expect_success('9b original balance', 'SET CONSTRAINTS ALL IMMEDIATE');
SET CONSTRAINTS ALL DEFERRED;
SELECT pg_temp.expect_success('9c first reversal insert',
 $sql$INSERT INTO finance_journals (id,tenant_id,voucher_number,voucher_type,entry_date,status,total_debit,total_credit,reversal_of_id)
 VALUES ('eeeeeeee-0000-0000-0000-000000000003','aaaaaaaa-0000-0000-0000-000000000001','T9RA','JOURNAL',CURRENT_DATE,'DRAFT',100,100,'dddddddd-0000-0000-0000-000000000010')$sql$);
SELECT pg_temp.expect_error('9d duplicate reversal rejected',
 $sql$INSERT INTO finance_journals (id,tenant_id,voucher_number,voucher_type,entry_date,status,total_debit,total_credit,reversal_of_id)
 VALUES ('eeeeeeee-0000-0000-0000-000000000004','aaaaaaaa-0000-0000-0000-000000000001','T9RB','JOURNAL',CURRENT_DATE,'DRAFT',100,100,'dddddddd-0000-0000-0000-000000000010')$sql$,
 '%finance_journals_tenant_reversal_unique%');
ROLLBACK TO SAVEPOINT t9; SET CONSTRAINTS ALL DEFERRED;

-- ===============================================================
-- 10. Incorrect reversal amounts — EXPECT FAIL (swap mismatch)
-- ===============================================================
SAVEPOINT t10;
SELECT pg_temp.expect_success('10a original create',
 $sql$SELECT pg_temp.mk_posted('dddddddd-0000-0000-0000-000000000011','aaaaaaaa-0000-0000-0000-000000000001','T10','bbbbbbbb-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000002',100)$sql$);
SELECT pg_temp.expect_success('10b original balance', 'SET CONSTRAINTS ALL IMMEDIATE');
SET CONSTRAINTS ALL DEFERRED;
SELECT pg_temp.expect_success('10c wrong reversal create+post',
 $sql$SELECT pg_temp.mk_reversal('eeeeeeee-0000-0000-0000-000000000005','dddddddd-0000-0000-0000-000000000011','aaaaaaaa-0000-0000-0000-000000000001','T10R','bbbbbbbb-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000002',100,false)$sql$);
SELECT pg_temp.expect_success('10d mark original REVERSED',
 $sql$UPDATE finance_journals SET status='REVERSED',updated_at=now() WHERE id='dddddddd-0000-0000-0000-000000000011'$sql$);
SELECT pg_temp.expect_error('10e incorrect reversal amounts rejected',
 'SET CONSTRAINTS ALL IMMEDIATE', '%do not exactly swap original%');
ROLLBACK TO SAVEPOINT t10; SET CONSTRAINTS ALL DEFERRED;

-- ===============================================================
-- 11a. Reversed journal financial mutation — EXPECT FAIL
-- ===============================================================
SAVEPOINT t11a;
SELECT pg_temp.expect_success('11a original create',
 $sql$SELECT pg_temp.mk_posted('dddddddd-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000001','T11A','bbbbbbbb-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000002',100)$sql$);
SELECT pg_temp.expect_success('11a original balance', 'SET CONSTRAINTS ALL IMMEDIATE');
SET CONSTRAINTS ALL DEFERRED;
SELECT pg_temp.expect_success('11a valid reversal create+post',
 $sql$SELECT pg_temp.mk_reversal('eeeeeeee-0000-0000-0000-000000000006','dddddddd-0000-0000-0000-000000000012','aaaaaaaa-0000-0000-0000-000000000001','T11AR','bbbbbbbb-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000002',100,true)$sql$);
SELECT pg_temp.expect_success('11a mark original REVERSED',
 $sql$UPDATE finance_journals SET status='REVERSED',updated_at=now() WHERE id='dddddddd-0000-0000-0000-000000000012'$sql$);
SELECT pg_temp.expect_success('11a valid reversal validation', 'SET CONSTRAINTS ALL IMMEDIATE');
SELECT pg_temp.expect_error('11b reversed financial mutation rejected',
 $sql$UPDATE finance_journals SET total_debit=1 WHERE id='dddddddd-0000-0000-0000-000000000012'$sql$,
 '%business fields are immutable%');
ROLLBACK TO SAVEPOINT t11a; SET CONSTRAINTS ALL DEFERRED;

-- ===============================================================
-- 11b. Reversed journal status mutation — EXPECT FAIL
-- ===============================================================
SAVEPOINT t11b;
SELECT pg_temp.expect_success('11b original create',
 $sql$SELECT pg_temp.mk_posted('dddddddd-0000-0000-0000-000000000013','aaaaaaaa-0000-0000-0000-000000000001','T11B','bbbbbbbb-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000002',100)$sql$);
SELECT pg_temp.expect_success('11b original balance', 'SET CONSTRAINTS ALL IMMEDIATE');
SET CONSTRAINTS ALL DEFERRED;
SELECT pg_temp.expect_success('11b valid reversal create+post',
 $sql$SELECT pg_temp.mk_reversal('eeeeeeee-0000-0000-0000-000000000007','dddddddd-0000-0000-0000-000000000013','aaaaaaaa-0000-0000-0000-000000000001','T11BR','bbbbbbbb-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000002',100,true)$sql$);
SELECT pg_temp.expect_success('11b mark original REVERSED',
 $sql$UPDATE finance_journals SET status='REVERSED',updated_at=now() WHERE id='dddddddd-0000-0000-0000-000000000013'$sql$);
SELECT pg_temp.expect_success('11b valid reversal validation', 'SET CONSTRAINTS ALL IMMEDIATE');
SELECT pg_temp.expect_error('11c reversed status mutation rejected',
 $sql$UPDATE finance_journals SET status='POSTED' WHERE id='dddddddd-0000-0000-0000-000000000013'$sql$,
 '%is REVERSED and cannot be modified%');
ROLLBACK TO SAVEPOINT t11b; SET CONSTRAINTS ALL DEFERRED;

-- ===============================================================
-- 12. POSTED with posted_by NULL — EXPECT FAIL
-- ===============================================================
SAVEPOINT t12;
SELECT pg_temp.expect_success('12a header',
 $sql$INSERT INTO finance_journals (id,tenant_id,voucher_number,voucher_type,entry_date,status,total_debit,total_credit)
 VALUES ('dddddddd-0000-0000-0000-000000000014','aaaaaaaa-0000-0000-0000-000000000001','T12','JOURNAL',CURRENT_DATE,'DRAFT',100,100)$sql$);
SELECT pg_temp.expect_success('12b lines',
 $sql$INSERT INTO finance_journal_lines (tenant_id,journal_id,account_id,debit,credit) VALUES
 ('aaaaaaaa-0000-0000-0000-000000000001','dddddddd-0000-0000-0000-000000000014','cccccccc-0000-0000-0000-000000000001',100,0),
 ('aaaaaaaa-0000-0000-0000-000000000001','dddddddd-0000-0000-0000-000000000014','cccccccc-0000-0000-0000-000000000002',0,100)$sql$);
SELECT pg_temp.expect_error('12c POSTED with posted_by NULL rejected',
 $sql$UPDATE finance_journals SET status='POSTED',posted_by=NULL,posted_at=now()
 WHERE id='dddddddd-0000-0000-0000-000000000014'$sql$,
 '%finance_journals_posted_metadata_required%');
ROLLBACK TO SAVEPOINT t12; SET CONSTRAINTS ALL DEFERRED;

-- ===============================================================
-- 13. POSTED with posted_at NULL — EXPECT FAIL
-- ===============================================================
SAVEPOINT t13;
SELECT pg_temp.expect_success('13a header',
 $sql$INSERT INTO finance_journals (id,tenant_id,voucher_number,voucher_type,entry_date,status,total_debit,total_credit)
 VALUES ('dddddddd-0000-0000-0000-000000000015','aaaaaaaa-0000-0000-0000-000000000001','T13','JOURNAL',CURRENT_DATE,'DRAFT',100,100)$sql$);
SELECT pg_temp.expect_success('13b lines',
 $sql$INSERT INTO finance_journal_lines (tenant_id,journal_id,account_id,debit,credit) VALUES
 ('aaaaaaaa-0000-0000-0000-000000000001','dddddddd-0000-0000-0000-000000000015','cccccccc-0000-0000-0000-000000000001',100,0),
 ('aaaaaaaa-0000-0000-0000-000000000001','dddddddd-0000-0000-0000-000000000015','cccccccc-0000-0000-0000-000000000002',0,100)$sql$);
SELECT pg_temp.expect_error('13c POSTED with posted_at NULL rejected',
 $sql$UPDATE finance_journals SET status='POSTED',posted_by='bbbbbbbb-0000-0000-0000-000000000001',posted_at=NULL
 WHERE id='dddddddd-0000-0000-0000-000000000015'$sql$,
 '%finance_journals_posted_metadata_required%');
ROLLBACK TO SAVEPOINT t13; SET CONSTRAINTS ALL DEFERRED;

-- Cleanup: all fixtures and temp functions are removed.
ROLLBACK;