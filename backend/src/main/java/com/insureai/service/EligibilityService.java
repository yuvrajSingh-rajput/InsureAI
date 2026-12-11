package com.insureai.service;

import java.time.LocalDate;

public interface EligibilityService {

    record EligibilityResult(boolean isEligible, String message, int calculatedAge) {}

    int calculateAgeOnDate(LocalDate dateOfBirth, LocalDate targetDate);

    EligibilityResult checkEligibility(LocalDate dateOfBirth, LocalDate startDate, int minEntryAge, int maxEntryAge);
}
