-- Flyway migration V4: Ensure Rajesh Verma (agent.verma@example.com) is seeded as AGENT
-- and align installment 4002/4003/4004 seed state to Capstone Spec Section 5.5

-- 1. Ensure Agent Rajesh Verma exists
INSERT INTO customer (customer_id, email, password_hash, full_name, date_of_birth, phone, role, status)
VALUES (1004, 'agent.verma@example.com', '{bcrypt}$2a$10$iHgxof/jo1kRaU4XCt7z8.IlEQax5/jd4PRQ/EDXVEw41iVK0OzJq', 'Rajesh Verma', '1985-06-15', '9876500001', 'AGENT', 'ACTIVE')
ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, role = 'AGENT', status = 'ACTIVE';

-- 2. Restore seed state for installment 4002 (500 paid, PARTIALLY_PAID) and 4003 (0 paid, PENDING)
UPDATE premium_installment
SET scheduled_amount = 1250.00, paid_amount = 500.00, payment_status = 'PARTIALLY_PAID', penalty_amount = 0.00
WHERE installment_id = 4002;

UPDATE premium_installment
SET scheduled_amount = 1250.00, paid_amount = 0.00, payment_status = 'PENDING', penalty_amount = 0.00
WHERE installment_id = 4003;

UPDATE premium_installment
SET scheduled_amount = 18000.00, paid_amount = 18000.00, payment_status = 'PAID', penalty_amount = 0.00
WHERE installment_id = 4004;

-- 3. Ensure payments 5001, 5002, 5003 match spec exactly
ALTER TABLE premium_payment DISABLE TRIGGER premium_payment_no_update_delete;

UPDATE premium_payment SET installment_id = 4001, amount_paid = 1250.00, penalty_amount = 0.00, transaction_reference = 'TXN-HD-000001', payment_date = '2026-11-20' WHERE payment_id = 5001;
UPDATE premium_payment SET installment_id = 4002, amount_paid = 500.00, penalty_amount = 0.00, transaction_reference = 'TXN-HD-000002', payment_date = '2026-12-20' WHERE payment_id = 5002;
UPDATE premium_payment SET installment_id = 4004, amount_paid = 18000.00, penalty_amount = 0.00, transaction_reference = 'TXN-HD-000003', payment_date = '2026-11-20' WHERE payment_id = 5003;

ALTER TABLE premium_payment ENABLE TRIGGER premium_payment_no_update_delete;

-- 4. Advance customer_id sequence past 1004
SELECT setval(pg_get_serial_sequence('customer', 'customer_id'), (SELECT max(customer_id) FROM customer));
