-- ============================================================================
-- Flyway Migration V5: FE-1 AI-Assisted Claim Assessment & Approval Schema
-- Source Mandate: Capstone Spec Section 4, Section 5.4, and Section 5.5.8
-- ============================================================================

-- 1. Dedicated sequence for claim number generation (CLM-<YYYY>-<0001..9999>)
CREATE SEQUENCE IF NOT EXISTS claim_number_seq START WITH 2 INCREMENT BY 1;

-- 2. insurance_claim table (Spec §5.4)
CREATE TABLE IF NOT EXISTS insurance_claim (
    claim_id BIGSERIAL PRIMARY KEY,
    claim_number VARCHAR(30) NOT NULL CONSTRAINT uq_insurance_claim_number UNIQUE,
    policy_id BIGINT NOT NULL REFERENCES customer_policy(policy_id),
    customer_id BIGINT NOT NULL REFERENCES customer(customer_id),
    claim_date DATE NOT NULL,
    claim_amount NUMERIC(19,2) NOT NULL CONSTRAINT chk_claim_amount_positive CHECK (claim_amount > 0),
    description TEXT NOT NULL,
    document_status VARCHAR(30) NOT NULL,
    claim_status VARCHAR(30) NOT NULL,
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    version BIGINT NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_insurance_claim_customer ON insurance_claim(customer_id);
CREATE INDEX IF NOT EXISTS idx_insurance_claim_policy ON insurance_claim(policy_id);
CREATE INDEX IF NOT EXISTS idx_insurance_claim_status ON insurance_claim(claim_status);

-- 3. claim_assessment table (Spec §5.4)
CREATE TABLE IF NOT EXISTS claim_assessment (
    assessment_id BIGSERIAL PRIMARY KEY,
    claim_id BIGINT NOT NULL REFERENCES insurance_claim(claim_id) ON DELETE CASCADE,
    premium_compliance VARCHAR(30) NOT NULL,
    policy_validity VARCHAR(30) NOT NULL,
    document_verified BOOLEAN NOT NULL,
    ai_summary TEXT,
    model_name VARCHAR(100),
    model_version VARCHAR(100),
    ai_source VARCHAR(20) NOT NULL DEFAULT 'AI',
    assessed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_claim_assessment_claim ON claim_assessment(claim_id);

-- 4. claim_decision table (Spec §5.4)
CREATE TABLE IF NOT EXISTS claim_decision (
    decision_id BIGSERIAL PRIMARY KEY,
    claim_id BIGINT NOT NULL REFERENCES insurance_claim(claim_id) ON DELETE CASCADE,
    final_status VARCHAR(30) NOT NULL,
    decision_reasons TEXT NOT NULL,
    processing_user_id VARCHAR(50) NOT NULL,
    decision_timestamp TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_claim_decision_claim ON claim_decision(claim_id);

-- 5. Seed Data from Capstone Spec §5.5.8
-- Note: Spec sample claim row says PENDING_REVIEW while decision row says APPROVED. Kept exactly as spec dictates.
INSERT INTO insurance_claim (claim_id, claim_number, policy_id, customer_id, claim_date, claim_amount, description, document_status, claim_status, submitted_at)
VALUES (8001, 'CLM-2027-0001', 3002, 1002, '2027-03-15', 85000.00, 'Hospitalization claim for scheduled treatment', 'AVAILABLE', 'PENDING_REVIEW', '2027-03-15 10:00:00+05:30')
ON CONFLICT (claim_number) DO NOTHING;

INSERT INTO claim_assessment (assessment_id, claim_id, premium_compliance, policy_validity, document_verified, ai_summary, model_name, model_version, ai_source, assessed_at)
VALUES (8101, 8001, 'COMPLIANT', 'VALID', TRUE, 'Policy and payment checks passed; manual review required.', 'configured-chat-model', 'deployment-v1', 'AI', '2027-03-15 10:05:00+05:30')
ON CONFLICT (assessment_id) DO NOTHING;

INSERT INTO claim_decision (decision_id, claim_id, final_status, decision_reasons, processing_user_id, decision_timestamp)
VALUES (8201, 8001, 'APPROVED', 'All mandatory deterministic conditions satisfied.', 'OPS-USER-101', '2027-03-16 14:30:00+05:30')
ON CONFLICT (decision_id) DO NOTHING;

-- Synchronize sequences past seeded keys
SELECT setval(pg_get_serial_sequence('insurance_claim', 'claim_id'), COALESCE((SELECT MAX(claim_id) FROM insurance_claim), 1));
SELECT setval(pg_get_serial_sequence('claim_assessment', 'assessment_id'), COALESCE((SELECT MAX(assessment_id) FROM claim_assessment), 1));
SELECT setval(pg_get_serial_sequence('claim_decision', 'decision_id'), COALESCE((SELECT MAX(decision_id) FROM claim_decision), 1));
