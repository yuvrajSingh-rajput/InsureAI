package com.insureai.util;

import com.insureai.enums.PaymentStatus;
import com.insureai.exception.BusinessRuleException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PaymentCalculatorTest {

    private final LocalDate dueDate = LocalDate.of(2026, 11, 20);
    private final LocalDate graceEndDate = LocalDate.of(2026, 12, 20);

    @Test
    @DisplayName("On-time full payment clears installment without penalty")
    void onTimeFullPayment() {
        LocalDate onTimeDate = LocalDate.of(2026, 12, 5);
        var result = PaymentCalculator.compute(
                new BigDecimal("1250.00"),
                BigDecimal.ZERO,
                BigDecimal.ZERO,
                dueDate,
                graceEndDate,
                onTimeDate,
                new BigDecimal("1250.00")
        );

        assertThat(result.penaltyToApply()).isEqualByComparingTo(BigDecimal.ZERO);
        assertThat(result.effectivePenalty()).isEqualByComparingTo(BigDecimal.ZERO);
        assertThat(result.penaltyPortionPaid()).isEqualByComparingTo(BigDecimal.ZERO);
        assertThat(result.principalPortionPaid()).isEqualByComparingTo("1250.00");
        assertThat(result.newPaidAmount()).isEqualByComparingTo("1250.00");
        assertThat(result.outstandingAfter()).isEqualByComparingTo(BigDecimal.ZERO);
        assertThat(result.newStatus()).isEqualTo(PaymentStatus.PAID);
    }

    @Test
    @DisplayName("On-time partial payment transitions status to PARTIALLY_PAID")
    void onTimePartialPayment() {
        LocalDate onTimeDate = LocalDate.of(2026, 11, 25);
        var result = PaymentCalculator.compute(
                new BigDecimal("1250.00"),
                BigDecimal.ZERO,
                BigDecimal.ZERO,
                dueDate,
                graceEndDate,
                onTimeDate,
                new BigDecimal("500.00")
        );

        assertThat(result.newStatus()).isEqualTo(PaymentStatus.PARTIALLY_PAID);
        assertThat(result.outstandingAfter()).isEqualByComparingTo("750.00");
    }

    @Test
    @DisplayName("Late payment after grace period applies 10% penalty on unpaid scheduled principal once")
    void latePaymentAppliesPenalty() {
        LocalDate lateDate = LocalDate.of(2026, 12, 25);
        var result = PaymentCalculator.compute(
                new BigDecimal("1250.00"),
                BigDecimal.ZERO,
                BigDecimal.ZERO,
                dueDate,
                graceEndDate,
                lateDate,
                new BigDecimal("1375.00")
        );

        assertThat(result.penaltyToApply()).isEqualByComparingTo("125.00");
        assertThat(result.effectivePenalty()).isEqualByComparingTo("125.00");
        assertThat(result.penaltyPortionPaid()).isEqualByComparingTo("125.00");
        assertThat(result.principalPortionPaid()).isEqualByComparingTo("1250.00");
        assertThat(result.newStatus()).isEqualTo(PaymentStatus.PAID);
    }

    @Test
    @DisplayName("Second late payment does not re-apply penalty if already applied")
    void secondLatePaymentDoesNotReapplyPenalty() {
        LocalDate lateDate = LocalDate.of(2026, 12, 28);
        var result = PaymentCalculator.compute(
                new BigDecimal("1250.00"),
                new BigDecimal("125.00"),
                new BigDecimal("500.00"),
                dueDate,
                graceEndDate,
                lateDate,
                new BigDecimal("875.00")
        );

        assertThat(result.penaltyToApply()).isEqualByComparingTo(BigDecimal.ZERO);
        assertThat(result.outstandingBefore()).isEqualByComparingTo("875.00");
        assertThat(result.newStatus()).isEqualTo(PaymentStatus.PAID);
    }

    @Test
    @DisplayName("Payment amount exceeding outstanding is rejected with BusinessRuleException")
    void overpaymentRejected() {
        LocalDate date = LocalDate.of(2026, 12, 5);
        assertThatThrownBy(() -> PaymentCalculator.compute(
                new BigDecimal("1250.00"),
                BigDecimal.ZERO,
                new BigDecimal("500.00"),
                dueDate,
                graceEndDate,
                date,
                new BigDecimal("800.00")
        )).isInstanceOf(BusinessRuleException.class);
    }
}
