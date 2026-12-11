-- Align seed data strictly with Capstone Specification section 5.5
-- Ensures installments 4001-4004 and payments 5001-5003 match spec exactly,
-- and resets sequences to HDP-2026-0003 and TXN-HD-000004.

-- 1. Clean up any runtime/test artifacts beyond seed scope
ALTER TABLE premium_payment DISABLE TRIGGER premium_payment_no_update_delete;
ALTER TABLE premium_payment DROP CONSTRAINT IF EXISTS premium_payment_installment_id_fkey;

DELETE FROM premium_payment WHERE payment_id > 5003;
DELETE FROM ai_recommendation_item WHERE recommendation_item_id > 7003;
DELETE FROM ai_recommendation_request WHERE recommendation_request_id > 6002;
DELETE FROM premium_installment WHERE installment_id > 4241 OR policy_id > 3002;
DELETE FROM customer_policy WHERE policy_id > 3002;

-- 2. Adjust installments to ensure 4004 is policy 3002 (as mandated by spec 5.5.4)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM premium_installment WHERE installment_id = 4241 AND policy_id = 3002) THEN
        -- Temporarily renumber 4004 so we can swap without primary key collision
        UPDATE premium_installment SET installment_id = 9999 WHERE installment_id = 4004;

        -- Move 4241 to 4004
        UPDATE premium_installment
        SET installment_id = 4004,
            policy_id = 3002,
            installment_number = 1,
            due_date = '2026-11-20',
            grace_period_end_date = '2026-12-20',
            scheduled_amount = 18000.00,
            paid_amount = 18000.00,
            payment_status = 'PAID'
        WHERE installment_id = 4241;

        -- Move old 4004 (from 9999) to 4241
        UPDATE premium_installment
        SET installment_id = 4241,
            policy_id = 3001,
            installment_number = 4,
            due_date = '2027-02-20',
            grace_period_end_date = '2027-03-20',
            scheduled_amount = 1250.00,
            paid_amount = 0.00,
            payment_status = 'PENDING'
        WHERE installment_id = 9999;
    END IF;
END $$;

-- Ensure 4001, 4002, 4003, 4004 have exact spec values and statuses
UPDATE premium_installment
SET scheduled_amount = 1250.00, paid_amount = 1250.00, payment_status = 'PAID', penalty_amount = 0.00
WHERE installment_id = 4001;

UPDATE premium_installment
SET scheduled_amount = 1250.00, paid_amount = 500.00, payment_status = 'PARTIALLY_PAID', penalty_amount = 0.00
WHERE installment_id = 4002;

UPDATE premium_installment
SET scheduled_amount = 1250.00, paid_amount = 0.00, payment_status = 'PENDING', penalty_amount = 0.00
WHERE installment_id = 4003;

UPDATE premium_installment
SET scheduled_amount = 18000.00, paid_amount = 18000.00, payment_status = 'PAID', penalty_amount = 0.00
WHERE installment_id = 4004;

-- 3. Verify and align payments 5001..5003
UPDATE premium_payment SET installment_id = 4001, amount_paid = 1250.00, penalty_amount = 0.00, transaction_reference = 'TXN-HD-000001' WHERE payment_id = 5001;
UPDATE premium_payment SET installment_id = 4002, amount_paid = 500.00, penalty_amount = 0.00, transaction_reference = 'TXN-HD-000002', payment_date = '2026-11-25' WHERE payment_id = 5002;
UPDATE premium_payment SET installment_id = 4004, amount_paid = 18000.00, penalty_amount = 0.00, transaction_reference = 'TXN-HD-000003', payment_date = '2026-11-20' WHERE payment_id = 5003;

-- Re-enable foreign key and immutable trigger
ALTER TABLE premium_payment ADD CONSTRAINT premium_payment_installment_id_fkey FOREIGN KEY (installment_id) REFERENCES premium_installment (installment_id);
ALTER TABLE premium_payment ENABLE TRIGGER premium_payment_no_update_delete;

-- 4. Reset sequences so next policy is HDP-2026-0003 and next payment is TXN-HD-000004
SELECT setval('policy_number_seq', 3, false);
SELECT setval('transaction_ref_seq', 4, false);

-- 5. Advance identity sequences past max seeded IDs
SELECT setval(pg_get_serial_sequence('customer', 'customer_id'), (SELECT max(customer_id) FROM customer));
SELECT setval(pg_get_serial_sequence('insurance_product', 'product_id'), (SELECT max(product_id) FROM insurance_product));
SELECT setval(pg_get_serial_sequence('customer_policy', 'policy_id'), (SELECT max(policy_id) FROM customer_policy));
SELECT setval(pg_get_serial_sequence('premium_installment', 'installment_id'), (SELECT max(installment_id) FROM premium_installment));
SELECT setval(pg_get_serial_sequence('premium_payment', 'payment_id'), (SELECT max(payment_id) FROM premium_payment));
SELECT setval(pg_get_serial_sequence('ai_recommendation_request', 'recommendation_request_id'), (SELECT max(recommendation_request_id) FROM ai_recommendation_request));
SELECT setval(pg_get_serial_sequence('ai_recommendation_item', 'recommendation_item_id'), (SELECT max(recommendation_item_id) FROM ai_recommendation_item));
