package com.insureai.service;

import com.insureai.dto.response.ClaimEligibilityResult;
import com.insureai.entity.Customer;
import com.insureai.entity.CustomerPolicy;
import com.insureai.entity.PremiumInstallment;
import com.insureai.entity.PremiumPayment;
import com.insureai.enums.ClaimStatus;
import com.insureai.enums.PaymentStatus;
import com.insureai.enums.PolicyStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class ClaimEligibilityEngineTest {

    private ClaimEligibilityEngine engine;
    private Clock fixedClock;

    @BeforeEach
    void setUp() {
        fixedClock = Clock.fixed(Instant.parse("2027-03-20T10:00:00Z"), ZoneId.of("UTC"));
        engine = new ClaimEligibilityEngine(fixedClock);
    }

    private CustomerPolicy createPolicy(Long policyId, String policyNumber, LocalDate start, LocalDate maturity, BigDecimal sumInsured, PolicyStatus status) {
        CustomerPolicy policy = new CustomerPolicy();
        policy.setPolicyId(policyId);
        policy.setPolicyNumber(policyNumber);
        policy.setStartDate(start);
        policy.setMaturityDate(maturity);
        policy.setSumInsured(sumInsured);
        policy.setStatus(status);
        Customer customer = new Customer();
        customer.setCustomerId(101L);
        policy.setCustomer(customer);
        return policy;
    }

    private PremiumInstallment createInstallment(Long id, Long policyId, int num, LocalDate due, LocalDate graceEnd, BigDecimal scheduled, BigDecimal paid, PaymentStatus status) {
        PremiumInstallment inst = new PremiumInstallment();
        inst.setInstallmentId(id);
        inst.setInstallmentNumber(num);
        inst.setDueDate(due);
        inst.setGracePeriodEndDate(graceEnd);
        inst.setScheduledAmount(scheduled);
        inst.setPaidAmount(paid);
        inst.setPenaltyAmount(BigDecimal.ZERO);
        inst.setPaymentStatus(status);
        return inst;
    }

    private PremiumPayment createPayment(Long id, PremiumInstallment installment, BigDecimal amount, LocalDate paymentDate) {
        PremiumPayment payment = new PremiumPayment();
        payment.setPaymentId(id);
        payment.setInstallment(installment);
        payment.setAmountPaid(amount);
        payment.setPaymentDate(paymentDate);
        return payment;
    }

    @Test
    @DisplayName("Meera's claim dated 2027-03-15 on policy 3002 passes premium compliance and gives PENDING_REVIEW")
    void meeraClaim_passesPremiumCompliance_returnsPendingReview() {
        CustomerPolicy policy = createPolicy(3002L, "HDP-2027-0002", LocalDate.of(2027, 1, 15), LocalDate.of(2037, 1, 15), new BigDecimal("1000000.00"), PolicyStatus.ACTIVE);

        PremiumInstallment inst1 = createInstallment(501L, 3002L, 1, LocalDate.of(2027, 1, 15), LocalDate.of(2027, 2, 14), new BigDecimal("5000.00"), new BigDecimal("5000.00"), PaymentStatus.PAID);
        PremiumInstallment inst2 = createInstallment(502L, 3002L, 2, LocalDate.of(2027, 4, 15), LocalDate.of(2027, 5, 15), new BigDecimal("5000.00"), BigDecimal.ZERO, PaymentStatus.PENDING);

        PremiumPayment pay1 = createPayment(601L, inst1, new BigDecimal("5000.00"), LocalDate.of(2027, 1, 15));

        LocalDate claimDate = LocalDate.of(2027, 3, 15);
        BigDecimal claimAmount = new BigDecimal("75000.00");

        ClaimEligibilityResult result = engine.evaluate(
                policy,
                List.of(inst1, inst2),
                List.of(pay1),
                claimDate,
                claimAmount,
                true
        );

        assertThat(result.derivedStatus()).isEqualTo(ClaimStatus.PENDING_REVIEW);
        assertThat(result.policyValid()).isTrue();
        assertThat(result.amountValid()).isTrue();
        assertThat(result.premiumCompliance()).isTrue();
        assertThat(result.paymentDefault()).isTrue();
        assertThat(result.documentsVerified()).isTrue();
    }

    @Test
    @DisplayName("Aarav's claim dated 2027-03-15 fails premium compliance (installment 2 partially paid 500/1250) -> REJECTED")
    void aaravClaim_partiallyPaidInstallment_returnsRejected() {
        CustomerPolicy policy = createPolicy(3001L, "HDP-2026-0001", LocalDate.of(2026, 11, 20), LocalDate.of(2046, 11, 19), new BigDecimal("5000000.00"), PolicyStatus.ACTIVE);

        PremiumInstallment inst1 = createInstallment(401L, 3001L, 1, LocalDate.of(2026, 11, 20), LocalDate.of(2026, 12, 20), new BigDecimal("1250.00"), new BigDecimal("1250.00"), PaymentStatus.PAID);
        PremiumInstallment inst2 = createInstallment(402L, 3001L, 2, LocalDate.of(2026, 12, 20), LocalDate.of(2027, 1, 19), new BigDecimal("1250.00"), new BigDecimal("500.00"), PaymentStatus.PARTIALLY_PAID);

        PremiumPayment pay1 = createPayment(501L, inst1, new BigDecimal("1250.00"), LocalDate.of(2026, 11, 20));
        PremiumPayment pay2 = createPayment(502L, inst2, new BigDecimal("500.00"), LocalDate.of(2026, 12, 22));

        LocalDate claimDate = LocalDate.of(2027, 3, 15);
        BigDecimal claimAmount = new BigDecimal("45000.00");

        ClaimEligibilityResult result = engine.evaluate(
                policy,
                List.of(inst1, inst2),
                List.of(pay1, pay2),
                claimDate,
                claimAmount,
                true
        );

        assertThat(result.derivedStatus()).isEqualTo(ClaimStatus.REJECTED);
        assertThat(result.premiumCompliance()).isFalse();
        assertThat(result.reasons()).anyMatch(r -> r.contains("Unpaid or partially paid premium installments exist"));
    }

    @Test
    @DisplayName("Claim date outside policy window returns REJECTED")
    void claimDate_outsidePolicyWindow_returnsRejected() {
        CustomerPolicy policy = createPolicy(3001L, "HDP-2026-0001", LocalDate.of(2026, 11, 20), LocalDate.of(2046, 11, 19), new BigDecimal("5000000.00"), PolicyStatus.ACTIVE);

        LocalDate claimDate = LocalDate.of(2026, 10, 15);
        BigDecimal claimAmount = new BigDecimal("10000.00");

        ClaimEligibilityResult result = engine.evaluate(
                policy,
                List.of(),
                List.of(),
                claimDate,
                claimAmount,
                true
        );

        assertThat(result.derivedStatus()).isEqualTo(ClaimStatus.REJECTED);
        assertThat(result.policyValid()).isFalse();
    }

    @Test
    @DisplayName("Documents unavailable returns PENDING_DOCUMENTS")
    void documentsUnavailable_returnsPendingDocuments() {
        CustomerPolicy policy = createPolicy(3002L, "HDP-2027-0002", LocalDate.of(2027, 1, 15), LocalDate.of(2037, 1, 15), new BigDecimal("1000000.00"), PolicyStatus.ACTIVE);
        PremiumInstallment inst1 = createInstallment(501L, 3002L, 1, LocalDate.of(2027, 1, 15), LocalDate.of(2027, 2, 14), new BigDecimal("5000.00"), new BigDecimal("5000.00"), PaymentStatus.PAID);
        PremiumPayment pay1 = createPayment(601L, inst1, new BigDecimal("5000.00"), LocalDate.of(2027, 1, 15));

        LocalDate claimDate = LocalDate.of(2027, 3, 15);
        BigDecimal claimAmount = new BigDecimal("50000.00");

        ClaimEligibilityResult result = engine.evaluate(
                policy,
                List.of(inst1),
                List.of(pay1),
                claimDate,
                claimAmount,
                false
        );

        assertThat(result.derivedStatus()).isEqualTo(ClaimStatus.PENDING_DOCUMENTS);
        assertThat(result.documentsVerified()).isFalse();
    }

    @Test
    @DisplayName("Payment made AFTER claim date does NOT count towards compliance on claim date")
    void paymentMadeAfterClaimDate_doesNotCountTowardsCompliance() {
        CustomerPolicy policy = createPolicy(3002L, "HDP-2027-0002", LocalDate.of(2027, 1, 15), LocalDate.of(2037, 1, 15), new BigDecimal("1000000.00"), PolicyStatus.ACTIVE);
        PremiumInstallment inst1 = createInstallment(501L, 3002L, 1, LocalDate.of(2027, 1, 15), LocalDate.of(2027, 2, 14), new BigDecimal("5000.00"), new BigDecimal("5000.00"), PaymentStatus.PAID);

        PremiumPayment payLate = createPayment(601L, inst1, new BigDecimal("5000.00"), LocalDate.of(2027, 3, 20));

        LocalDate claimDate = LocalDate.of(2027, 3, 15);
        BigDecimal claimAmount = new BigDecimal("50000.00");

        ClaimEligibilityResult result = engine.evaluate(
                policy,
                List.of(inst1),
                List.of(payLate),
                claimDate,
                claimAmount,
                true
        );

        assertThat(result.derivedStatus()).isEqualTo(ClaimStatus.REJECTED);
        assertThat(result.premiumCompliance()).isFalse();
    }
}
