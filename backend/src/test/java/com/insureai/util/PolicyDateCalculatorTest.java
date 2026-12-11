package com.insureai.util;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PolicyDateCalculatorTest {

    @Test
    @DisplayName("Calculates maturity date correctly: startDate + termMonths - 1 day")
    void shouldCalculateMaturityDateCorrectly() {
        LocalDate start = LocalDate.of(2026, 11, 20);
        LocalDate maturity = PolicyDateCalculator.calculateMaturityDate(start, 240);
        assertThat(maturity).isEqualTo(LocalDate.of(2046, 11, 19));

        LocalDate healthMaturity = PolicyDateCalculator.calculateMaturityDate(start, 12);
        assertThat(healthMaturity).isEqualTo(LocalDate.of(2027, 11, 19));
    }

    @Test
    @DisplayName("Handles month-end boundaries safely including Jan 31 and leap year Feb 29")
    void shouldHandleMonthEndBoundaries() {
        LocalDate startJan31 = LocalDate.of(2026, 1, 31);
        LocalDate maturity1Month = PolicyDateCalculator.calculateMaturityDate(startJan31, 1);
        assertThat(maturity1Month).isEqualTo(LocalDate.of(2026, 2, 27));

        LocalDate startJan31Leap = LocalDate.of(2024, 1, 31);
        LocalDate maturityLeap = PolicyDateCalculator.calculateMaturityDate(startJan31Leap, 1);
        assertThat(maturityLeap).isEqualTo(LocalDate.of(2024, 2, 28));

        LocalDate startFeb29 = LocalDate.of(2024, 2, 29);
        LocalDate maturityFeb29 = PolicyDateCalculator.calculateMaturityDate(startFeb29, 12);
        assertThat(maturityFeb29).isEqualTo(LocalDate.of(2025, 2, 27));
    }

    @Test
    @DisplayName("Rejects null startDate or non-positive term")
    void shouldRejectInvalidInputs() {
        assertThatThrownBy(() -> PolicyDateCalculator.calculateMaturityDate(null, 12))
                .isInstanceOf(IllegalArgumentException.class);

        assertThatThrownBy(() -> PolicyDateCalculator.calculateMaturityDate(LocalDate.now(), 0))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
