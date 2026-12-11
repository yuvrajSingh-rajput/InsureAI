-- Seed data derived from Capstone Specification section 5.5.
-- Demo password for ALL seeded users: Demo@1234 ({bcrypt}$2a$10$iHgxof/jo1kRaU4XCt7z8.IlEQax5/jd4PRQ/EDXVEw41iVK0OzJq)
-- Seeded entities:
--  - Customers: 1001 (Aarav Sharma), 1002 (Meera Iyer), 1003 (Rohan Verma) + Agents: 1000 (Priya Nair), 1004 (Rajesh Verma)
--  - Products: 201 (HD-TERM-001), 202 (HD-HEALTH-001), 203 (HD-SAV-001)
--  - Policies: 3001 (HDP-2026-0001, Aarav), 3002 (HDP-2026-0002, Meera)
--  - Installments: 4001 (#1 PAID), 4002 (#2 PARTIALLY_PAID 500), 4003 (#3 PENDING), 4004 (Policy 3002 #1 PAID), 4005..4241 (Policy 3001 #4..#240 PENDING)
--  - Payments: 5001 (TXN-HD-000001, 1250 UPI), 5002 (TXN-HD-000002, 500 NET_BANKING), 5003 (TXN-HD-000003, 18000 CARD on 4004)
--  - AI Requests: 6001 (Aarav), 6002 (Rohan)
--  - AI Items: 7001 (Req 6001, Prod 201), 7002 (Req 6001, Prod 203), 7003 (Req 6002, Prod 202)

-- 5.5.1 customer
INSERT INTO customer (customer_id, email, password_hash, full_name, date_of_birth, phone, role, status) VALUES
 (1000, 'priya.nair@healthdekho.com',  '{bcrypt}$2a$10$iHgxof/jo1kRaU4XCt7z8.IlEQax5/jd4PRQ/EDXVEw41iVK0OzJq', 'Priya Nair',    '1988-03-05', '9876500000', 'AGENT',    'ACTIVE'),
 (1001, 'aarav.sharma@example.com',    '{bcrypt}$2a$10$iHgxof/jo1kRaU4XCt7z8.IlEQax5/jd4PRQ/EDXVEw41iVK0OzJq', 'Aarav Sharma',  '1990-04-15', '9876501001', 'CUSTOMER', 'ACTIVE'),
 (1002, 'meera.iyer@example.com',      '{bcrypt}$2a$10$iHgxof/jo1kRaU4XCt7z8.IlEQax5/jd4PRQ/EDXVEw41iVK0OzJq', 'Meera Iyer',    '1985-09-22', '9876501002', 'CUSTOMER', 'ACTIVE'),
 (1003, 'rohan.verma@example.com',     '{bcrypt}$2a$10$iHgxof/jo1kRaU4XCt7z8.IlEQax5/jd4PRQ/EDXVEw41iVK0OzJq', 'Rohan Verma',   '2000-01-10', '9876501003', 'CUSTOMER', 'ACTIVE'),
 (1004, 'agent.verma@example.com',     '{bcrypt}$2a$10$iHgxof/jo1kRaU4XCt7z8.IlEQax5/jd4PRQ/EDXVEw41iVK0OzJq', 'Rajesh Verma',  '1985-06-15', '9876500001', 'AGENT',    'ACTIVE');

-- 5.5.2 insurance_product
INSERT INTO insurance_product (product_id, product_code, policy_name, policy_type, term_months, premium_frequency, premium_amount, sum_insured, min_entry_age, max_entry_age, description, active) VALUES
 (201, 'HD-TERM-001',   'HealthDekho Secure Term',   'TERM',    240, 'MONTHLY',   1250.00, 5000000.00, 18, 60, 'Pure life cover for income protection over 20 years.', TRUE),
 (202, 'HD-HEALTH-001', 'HealthDekho Family Health', 'HEALTH',   12, 'YEARLY',   18000.00, 1000000.00, 18, 65, 'Annual floater health cover for you and your family.', TRUE),
 (203, 'HD-SAV-001',    'HealthDekho Smart Savings', 'SAVINGS', 120, 'QUARTERLY', 7500.00, 1500000.00, 21, 55, 'Disciplined 10-year savings with life cover.', TRUE);

-- 5.5.3 customer_policy
INSERT INTO customer_policy (policy_id, policy_number, customer_id, product_id, start_date, maturity_date, premium_frequency, premium_amount, sum_insured, total_premium_payable, status) VALUES
 (3001, 'HDP-2026-0001', 1001, 201, '2026-11-20', '2046-11-19', 'MONTHLY', 1250.00, 5000000.00, 300000.00, 'ACTIVE'),
 (3002, 'HDP-2026-0002', 1002, 202, '2026-11-20', '2027-11-19', 'YEARLY', 18000.00, 1000000.00, 18000.00, 'ACTIVE');

-- 5.5.4 premium_installment: Policy 3001 installments #1..#3
INSERT INTO premium_installment (installment_id, policy_id, installment_number, due_date, grace_period_end_date, scheduled_amount, paid_amount, payment_status) VALUES
 (4001, 3001, 1, '2026-11-20', '2026-12-20', 1250.00, 1250.00, 'PAID'),
 (4002, 3001, 2, '2026-12-20', '2027-01-20', 1250.00,  500.00, 'PARTIALLY_PAID'),
 (4003, 3001, 3, '2027-01-20', '2027-02-20', 1250.00,    0.00, 'PENDING');

-- 5.5.4 premium_installment: Policy 3002 installment #1 (mandated ID 4004 by spec 5.5.4)
INSERT INTO premium_installment (installment_id, policy_id, installment_number, due_date, grace_period_end_date, scheduled_amount, paid_amount, payment_status) VALUES
 (4004, 3002, 1, '2026-11-20', '2026-12-20', 18000.00, 18000.00, 'PAID');

-- Policy 3001 remaining installments (#4..#240) to satisfy full contract schedule (IDs 4005..4241)
INSERT INTO premium_installment (installment_id, policy_id, installment_number, due_date, grace_period_end_date, scheduled_amount, paid_amount, payment_status)
SELECT 4001 + n, 3001, n,
       (DATE '2026-11-20' + ((n - 1) * INTERVAL '1 month'))::date,
       (DATE '2026-11-20' + ((n - 1) * INTERVAL '1 month') + INTERVAL '1 month')::date,
       1250.00,
       0.00,
       'PENDING'
FROM generate_series(4, 240) AS n;

-- 5.5.5 premium_payment
INSERT INTO premium_payment (payment_id, installment_id, transaction_reference, payment_date, amount_paid, penalty_amount, payment_method) VALUES
 (5001, 4001, 'TXN-HD-000001', '2026-11-20', 1250.00,  0.00, 'UPI'),
 (5002, 4002, 'TXN-HD-000002', '2026-12-20',  500.00,  0.00, 'NET_BANKING'),
 (5003, 4004, 'TXN-HD-000003', '2026-11-20', 18000.00, 0.00, 'CARD');

-- 5.5.6 ai_recommendation_request
INSERT INTO ai_recommendation_request (recommendation_request_id, customer_id, insurance_goals, preferred_term_months, preferred_policy_type, calculated_age, model_name, model_version, prompt_version, generation_source, requested_at) VALUES
 (6001, 1001, 'Family income protection',        240, 'TERM',   36, 'configured-chat-model', 'deployment-v1', 'rec-v1', 'AI', '2026-11-20 10:15:00+05:30'),
 (6002, 1003, 'Health coverage for self and parents', 12, 'HEALTH', 26, 'configured-chat-model', 'deployment-v1', 'rec-v1', 'AI', '2026-11-20 10:30:00+05:30');

-- 5.5.7 ai_recommendation_item
INSERT INTO ai_recommendation_item (recommendation_item_id, recommendation_request_id, product_id, rank_order, recommendation_reason, suitability, selected_for_registration) VALUES
 (7001, 6001, 201, 1, 'Long-term protection aligned with income-replacement goal', 'HIGH',   TRUE),
 (7002, 6001, 203, 2, 'Savings option supports a secondary wealth goal',           'MEDIUM', FALSE),
 (7003, 6002, 202, 1, 'Annual family health cover matches stated preference',      'HIGH',   FALSE);

-- Move sequences past explicitly seeded IDs
SELECT setval(pg_get_serial_sequence('customer', 'customer_id'),                 (SELECT max(customer_id) FROM customer));
SELECT setval(pg_get_serial_sequence('insurance_product', 'product_id'),         (SELECT max(product_id) FROM insurance_product));
SELECT setval(pg_get_serial_sequence('customer_policy', 'policy_id'),            (SELECT max(policy_id) FROM customer_policy));
SELECT setval(pg_get_serial_sequence('premium_installment', 'installment_id'),   (SELECT max(installment_id) FROM premium_installment));
SELECT setval(pg_get_serial_sequence('premium_payment', 'payment_id'),           (SELECT max(payment_id) FROM premium_payment));
SELECT setval(pg_get_serial_sequence('ai_recommendation_request', 'recommendation_request_id'), (SELECT max(recommendation_request_id) FROM ai_recommendation_request));
SELECT setval(pg_get_serial_sequence('ai_recommendation_item', 'recommendation_item_id'),       (SELECT max(recommendation_item_id) FROM ai_recommendation_item));
