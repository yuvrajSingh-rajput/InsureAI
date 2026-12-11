package com.insureai.util;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PremiumCalculatorTest {

    @Test
    @DisplayName("Calculates installment counts for monthly, quarterly, yearly frequencies")
    void shouldCalculateInstallmentCounts() {
        assertThat(PremiumCalculator.calculateInstallmentCount(240, 1)).isEqualTo(240);
        assertThat(PremiumCalculator.calculateInstallmentCount(12, 12)).isEqualTo(1);
        assertThat(PremiumCalculator.calculateInstallmentCount(120, 3)).isEqualTo(40);
    }

    @Test
    @DisplayName("Calculates total premium payable matching seed data exact amounts")
    void shouldCalculateTotalPremiumPayable() {
        BigDecimal termTotal = PremiumCalculator.calculateTotalPremiumPayable(new BigDecimal("1250.00"), 240);
        assertThat(termTotal).isEqualByComparingTo("300000.00");

        BigDecimal healthTotal = PremiumCalculator.calculateTotalPremiumPayable(new BigDecimal("18000.00"), 1);
        assertThat(healthTotal).isEqualByComparingTo("18000.00");

        BigDecimal savingsTotal = PremiumCalculator.calculateTotalPremiumPayable(new BigDecimal("7500.00"), 40);
        assertThat(savingsTotal).isEqualByComparingTo("300000.00");
    }

    @Test
    @DisplayName("Rejects non-divisible term or non-positive amounts")
    void shouldRejectInvalidInputs() {
        assertThatThrownBy(() -> PremiumCalculator.calculateInstallmentCount(15, 6))
                .isInstanceOf(IllegalArgumentException.class);

        assertThatThrownBy(() -> PremiumCalculator.calculateTotalPremiumPayable(new BigDecimal("-100.00"), 10))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
