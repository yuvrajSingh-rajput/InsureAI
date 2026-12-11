package com.insureai.util;

import java.time.LocalDate;

public final class PolicyDateCalculator {

    private PolicyDateCalculator() {}

    public static LocalDate calculateMaturityDate(LocalDate startDate, int termMonths) {
        if (startDate == null) {
            throw new IllegalArgumentException("Start date cannot be null");
        }
        if (termMonths <= 0) {
            throw new IllegalArgumentException("Term months must be positive");
        }
        return startDate.plusMonths(termMonths).minusDays(1);
    }
}
