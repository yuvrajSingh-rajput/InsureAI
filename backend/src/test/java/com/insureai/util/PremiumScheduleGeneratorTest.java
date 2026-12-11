package com.insureai.util;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class PremiumScheduleGeneratorTest {

    @Test
    @DisplayName("Generates schedule with installment #1 due on start date and graceEnd 1 month later")
    void shouldGenerateScheduleCorrectly() {
        LocalDate start = LocalDate.of(2026, 11, 20);
        List<PremiumScheduleGenerator.InstallmentDraft> drafts =
                PremiumScheduleGenerator.generateSchedule(start, 12, 12, new BigDecimal("18000.00"));

        assertThat(drafts).hasSize(1);
        PremiumScheduleGenerator.InstallmentDraft first = drafts.getFirst();
        assertThat(first.installmentNumber()).isEqualTo(1);
        assertThat(first.dueDate()).isEqualTo(LocalDate.of(2026, 11, 20));
        assertThat(first.gracePeriodEndDate()).isEqualTo(LocalDate.of(2026, 12, 20));
        assertThat(first.scheduledAmount()).isEqualByComparingTo("18000.00");
    }

    @Test
    @DisplayName("Generates multi-installment schedule for quarterly payments")
    void shouldGenerateQuarterlySchedule() {
        LocalDate start = LocalDate.of(2026, 1, 1);
        List<PremiumScheduleGenerator.InstallmentDraft> drafts =
                PremiumScheduleGenerator.generateSchedule(start, 12, 3, new BigDecimal("5000.00"));

        assertThat(drafts).hasSize(4);
        assertThat(drafts.get(0).dueDate()).isEqualTo(LocalDate.of(2026, 1, 1));
        assertThat(drafts.get(1).dueDate()).isEqualTo(LocalDate.of(2026, 4, 1));
        assertThat(drafts.get(2).dueDate()).isEqualTo(LocalDate.of(2026, 7, 1));
        assertThat(drafts.get(3).dueDate()).isEqualTo(LocalDate.of(2026, 10, 1));
    }
}
