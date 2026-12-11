package com.insureai.util;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

public final class PremiumScheduleGenerator {

    private PremiumScheduleGenerator() {}

    public record InstallmentDraft(
            int installmentNumber,
            LocalDate dueDate,
            LocalDate gracePeriodEndDate,
            BigDecimal scheduledAmount
    ) {}

    public static List<InstallmentDraft> generateSchedule(LocalDate startDate, int termMonths, int freqMonths, BigDecimal premiumAmount) {
        int count = PremiumCalculator.calculateInstallmentCount(termMonths, freqMonths);
        List<InstallmentDraft> drafts = new ArrayList<>(count);

        for (int n = 1; n <= count; n++) {
            LocalDate dueDate = startDate.plusMonths((long) (n - 1) * freqMonths);
            LocalDate gracePeriodEndDate = dueDate.plusMonths(1);
            drafts.add(new InstallmentDraft(n, dueDate, gracePeriodEndDate, premiumAmount));
        }

        return drafts;
    }
}
