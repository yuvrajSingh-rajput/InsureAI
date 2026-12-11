package com.insureai.integration;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.annotation.DirtiesContext;

import java.math.BigDecimal;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class DatabaseSeedComplianceIntegrationTest {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    @DisplayName("Verify core table row counts matching Capstone Spec Section 5.5")
    void verifyTableRowCounts() {
        Integer customerCount = jdbcTemplate.queryForObject("SELECT count(*) FROM customer", Integer.class);
        Integer productCount = jdbcTemplate.queryForObject("SELECT count(*) FROM insurance_product", Integer.class);
        Integer policyCount = jdbcTemplate.queryForObject("SELECT count(*) FROM customer_policy", Integer.class);
        Integer installmentCount = jdbcTemplate.queryForObject("SELECT count(*) FROM premium_installment", Integer.class);
        Integer paymentCount = jdbcTemplate.queryForObject("SELECT count(*) FROM premium_payment", Integer.class);
        Integer recRequestCount = jdbcTemplate.queryForObject("SELECT count(*) FROM ai_recommendation_request", Integer.class);
        Integer recItemCount = jdbcTemplate.queryForObject("SELECT count(*) FROM ai_recommendation_item", Integer.class);

        assertThat(customerCount).isGreaterThanOrEqualTo(4);
        assertThat(productCount).isGreaterThanOrEqualTo(3);
        assertThat(policyCount).isGreaterThanOrEqualTo(2);
        assertThat(installmentCount).isGreaterThanOrEqualTo(241);
        assertThat(paymentCount).isGreaterThanOrEqualTo(3);
        assertThat(recRequestCount).isGreaterThanOrEqualTo(2);
        assertThat(recItemCount).isGreaterThanOrEqualTo(3);
    }

    @Test
    @DisplayName("Verify Customer BCrypt passwords and role constraints")
    void verifyCustomerDetails() {
        Map<String, Object> aarav = jdbcTemplate.queryForMap(
                "SELECT email, password_hash, role, status FROM customer WHERE customer_id = 1001");
        assertThat(aarav.get("email")).isEqualTo("aarav.sharma@example.com");
        assertThat((String) aarav.get("password_hash")).startsWith("{bcrypt}$2a$10$");
        assertThat(aarav.get("role")).isEqualTo("CUSTOMER");
        assertThat(aarav.get("status")).isEqualTo("ACTIVE");

        Map<String, Object> agent = jdbcTemplate.queryForMap(
                "SELECT email, role FROM customer WHERE customer_id = 1000");
        assertThat(agent.get("email")).isEqualTo("priya.nair@healthdekho.com");
        assertThat(agent.get("role")).isEqualTo("AGENT");
    }

    @Test
    @DisplayName("Verify Policies and total premium consistency (300000.00 and 18000.00)")
    void verifyPolicyTotals() {
        Map<String, Object> p3001 = jdbcTemplate.queryForMap(
                "SELECT policy_number, total_premium_payable, status FROM customer_policy WHERE policy_id = 3001");
        assertThat(p3001.get("policy_number")).isEqualTo("HDP-2026-0001");
        assertThat(new BigDecimal(p3001.get("total_premium_payable").toString())).isEqualByComparingTo("300000.00");
        assertThat(p3001.get("status")).isEqualTo("ACTIVE");

        Map<String, Object> p3002 = jdbcTemplate.queryForMap(
                "SELECT policy_number, total_premium_payable, status FROM customer_policy WHERE policy_id = 3002");
        assertThat(p3002.get("policy_number")).isEqualTo("HDP-2026-0002");
        assertThat(new BigDecimal(p3002.get("total_premium_payable").toString())).isEqualByComparingTo("18000.00");
        assertThat(p3002.get("status")).isEqualTo("ACTIVE");

        BigDecimal sum3001 = jdbcTemplate.queryForObject(
                "SELECT sum(scheduled_amount) FROM premium_installment WHERE policy_id = 3001", BigDecimal.class);
        assertThat(sum3001).isEqualByComparingTo("300000.00");

        BigDecimal sum3002 = jdbcTemplate.queryForObject(
                "SELECT sum(scheduled_amount) FROM premium_installment WHERE policy_id = 3002", BigDecimal.class);
        assertThat(sum3002).isEqualByComparingTo("18000.00");
    }

    @Test
    @DisplayName("Verify exact Installments 4001..4004 values and payment statuses from Spec 5.5.4")
    void verifyInstallmentDetails() {
        Map<String, Object> i4001 = jdbcTemplate.queryForMap(
                "SELECT policy_id, installment_number, scheduled_amount, paid_amount, payment_status FROM premium_installment WHERE installment_id = 4001");
        assertThat(i4001.get("policy_id")).isEqualTo(3001L);
        assertThat(i4001.get("installment_number")).isEqualTo(1);
        assertThat(new BigDecimal(i4001.get("scheduled_amount").toString())).isEqualByComparingTo("1250.00");
        assertThat(new BigDecimal(i4001.get("paid_amount").toString())).isEqualByComparingTo("1250.00");
        assertThat(i4001.get("payment_status")).isEqualTo("PAID");

        Map<String, Object> i4002 = jdbcTemplate.queryForMap(
                "SELECT policy_id, installment_number, scheduled_amount, paid_amount, payment_status FROM premium_installment WHERE installment_id = 4002");
        assertThat(i4002.get("policy_id")).isEqualTo(3001L);
        assertThat(i4002.get("installment_number")).isEqualTo(2);
        assertThat(new BigDecimal(i4002.get("scheduled_amount").toString())).isEqualByComparingTo("1250.00");
        assertThat(new BigDecimal(i4002.get("paid_amount").toString())).isEqualByComparingTo("500.00");
        assertThat(i4002.get("payment_status")).isEqualTo("PARTIALLY_PAID");

        Map<String, Object> i4003 = jdbcTemplate.queryForMap(
                "SELECT policy_id, installment_number, scheduled_amount, paid_amount, payment_status FROM premium_installment WHERE installment_id = 4003");
        assertThat(i4003.get("policy_id")).isEqualTo(3001L);
        assertThat(i4003.get("installment_number")).isEqualTo(3);
        assertThat(new BigDecimal(i4003.get("scheduled_amount").toString())).isEqualByComparingTo("1250.00");
        assertThat(new BigDecimal(i4003.get("paid_amount").toString())).isEqualByComparingTo("0.00");
        assertThat(i4003.get("payment_status")).isEqualTo("PENDING");

        Map<String, Object> i4004 = jdbcTemplate.queryForMap(
                "SELECT policy_id, installment_number, scheduled_amount, paid_amount, payment_status FROM premium_installment WHERE installment_id = 4004");
        assertThat(i4004.get("policy_id")).isEqualTo(3002L);
        assertThat(i4004.get("installment_number")).isEqualTo(1);
        assertThat(new BigDecimal(i4004.get("scheduled_amount").toString())).isEqualByComparingTo("18000.00");
        assertThat(new BigDecimal(i4004.get("paid_amount").toString())).isEqualByComparingTo("18000.00");
        assertThat(i4004.get("payment_status")).isEqualTo("PAID");
    }

    @Test
    @DisplayName("Verify Payments 5001..5003 with TXN-HD-000001..3")
    void verifyPaymentDetails() {
        Map<String, Object> p5001 = jdbcTemplate.queryForMap(
                "SELECT installment_id, transaction_reference, amount_paid, payment_method FROM premium_payment WHERE payment_id = 5001");
        assertThat(p5001.get("installment_id")).isEqualTo(4001L);
        assertThat(p5001.get("transaction_reference")).isEqualTo("TXN-HD-000001");
        assertThat(new BigDecimal(p5001.get("amount_paid").toString())).isEqualByComparingTo("1250.00");
        assertThat(p5001.get("payment_method")).isEqualTo("UPI");

        Map<String, Object> p5002 = jdbcTemplate.queryForMap(
                "SELECT installment_id, transaction_reference, amount_paid, payment_method FROM premium_payment WHERE payment_id = 5002");
        assertThat(p5002.get("installment_id")).isEqualTo(4002L);
        assertThat(p5002.get("transaction_reference")).isEqualTo("TXN-HD-000002");
        assertThat(new BigDecimal(p5002.get("amount_paid").toString())).isEqualByComparingTo("500.00");
        assertThat(p5002.get("payment_method")).isEqualTo("NET_BANKING");

        Map<String, Object> p5003 = jdbcTemplate.queryForMap(
                "SELECT installment_id, transaction_reference, amount_paid, payment_method FROM premium_payment WHERE payment_id = 5003");
        assertThat(p5003.get("installment_id")).isEqualTo(4004L);
        assertThat(p5003.get("transaction_reference")).isEqualTo("TXN-HD-000003");
        assertThat(new BigDecimal(p5003.get("amount_paid").toString())).isEqualByComparingTo("18000.00");
        assertThat(p5003.get("payment_method")).isEqualTo("CARD");
    }

    @Test
    @DisplayName("Verify sequences continue after seed (next policy >= 3, next txn >= 4)")
    void verifySequences() {
        Long nextPolicySeq = jdbcTemplate.queryForObject("SELECT nextval('policy_number_seq')", Long.class);
        assertThat(nextPolicySeq).isGreaterThanOrEqualTo(3L);

        Long nextTxnSeq = jdbcTemplate.queryForObject("SELECT nextval('transaction_ref_seq')", Long.class);
        assertThat(nextTxnSeq).isGreaterThanOrEqualTo(4L);
    }

    @Test
    @DisplayName("Verify database-level constraints (duplicate policy, immutable payments)")
    void verifyConstraints() {
        assertThatThrownBy(() -> jdbcTemplate.update(
                "INSERT INTO customer_policy (policy_number, customer_id, product_id, start_date, maturity_date, premium_frequency, premium_amount, sum_insured, total_premium_payable) " +
                "VALUES ('HDP-2026-9999', 1001, 201, '2026-11-20', '2046-11-19', 'MONTHLY', 1250, 5000000, 300000)"
        )).hasMessageContaining("uq_policy_customer_product");

        assertThatThrownBy(() -> jdbcTemplate.update(
                "INSERT INTO premium_installment (policy_id, installment_number, due_date, grace_period_end_date, scheduled_amount) " +
                "VALUES (3001, 1, '2026-11-20', '2026-12-20', 1250)"
        )).hasMessageContaining("uq_installment_policy_no");

        assertThatThrownBy(() -> jdbcTemplate.update(
                "UPDATE premium_payment SET amount_paid = 9999.00 WHERE payment_id = 5001"
        )).hasMessageContaining("premium_payment rows are immutable");
    }
}
