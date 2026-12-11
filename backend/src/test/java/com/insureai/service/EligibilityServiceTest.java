package com.insureai.service;

import com.insureai.exception.BusinessRuleException;
import com.insureai.service.impl.EligibilityServiceImpl;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class EligibilityServiceTest {

    private final EligibilityService service = new EligibilityServiceImpl();

    @Test
    @DisplayName("Calculates exact age on given start date")
    void shouldCalculateAgeCorrectly() {
        LocalDate dob = LocalDate.of(1990, 4, 15);
        LocalDate onDate = LocalDate.of(2026, 11, 20);
        int age = service.calculateAgeOnDate(dob, onDate);
        assertThat(age).isEqualTo(36);
    }

    @Test
    @DisplayName("Validates eligibility: returns true when within [minEntryAge, maxEntryAge]")
    void shouldBeEligible() {
        LocalDate dob = LocalDate.of(2000, 1, 10);
        LocalDate start = LocalDate.of(2026, 11, 20);
        var res = service.checkEligibility(dob, start, 18, 60);

        assertThat(res.isEligible()).isTrue();
        assertThat(res.calculatedAge()).isEqualTo(26);
    }

    @Test
    @DisplayName("Validates exact boundary entry age: eligible at minEntryAge and maxEntryAge")
    void shouldBeEligibleAtBoundaries() {
        LocalDate start = LocalDate.of(2026, 11, 20);

        LocalDate dobMin = LocalDate.of(2005, 11, 20);
        var resMin = service.checkEligibility(dobMin, start, 21, 55);
        assertThat(resMin.isEligible()).isTrue();
        assertThat(resMin.calculatedAge()).isEqualTo(21);

        LocalDate dobMax = LocalDate.of(1971, 11, 20);
        var resMax = service.checkEligibility(dobMax, start, 21, 55);
        assertThat(resMax.isEligible()).isTrue();
        assertThat(resMax.calculatedAge()).isEqualTo(55);
    }

    @Test
    @DisplayName("Validates off-by-one boundary entry age: ineligible below minEntryAge or above maxEntryAge")
    void shouldBeIneligibleOffByOneBoundaries() {
        LocalDate start = LocalDate.of(2026, 11, 20);

        LocalDate dobBelowMin = LocalDate.of(2005, 11, 21);
        var resBelow = service.checkEligibility(dobBelowMin, start, 21, 55);
        assertThat(resBelow.isEligible()).isFalse();
        assertThat(resBelow.calculatedAge()).isEqualTo(20);

        LocalDate dobAboveMax = LocalDate.of(1970, 11, 19);
        var resAbove = service.checkEligibility(dobAboveMax, start, 21, 55);
        assertThat(resAbove.isEligible()).isFalse();
        assertThat(resAbove.calculatedAge()).isEqualTo(56);
    }

    @Test
    @DisplayName("Rejects DOB in future with BusinessRuleException")
    void shouldRejectFutureDob() {
        LocalDate futureDob = LocalDate.now().plusDays(10);
        assertThatThrownBy(() -> service.calculateAgeOnDate(futureDob, LocalDate.now()))
                .isInstanceOf(BusinessRuleException.class);
    }
}
