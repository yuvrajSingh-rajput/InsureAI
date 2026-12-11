package com.insureai.service.impl;

import com.insureai.exception.BusinessRuleException;
import com.insureai.service.EligibilityService;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.Period;

@Service
public class EligibilityServiceImpl implements EligibilityService {

    @Override
    public int calculateAgeOnDate(LocalDate dateOfBirth, LocalDate targetDate) {
        if (dateOfBirth == null) {
            throw new IllegalArgumentException("Date of birth cannot be null");
        }
        if (targetDate == null) {
            throw new IllegalArgumentException("Target date cannot be null");
        }
        if (dateOfBirth.isAfter(targetDate)) {
            throw new BusinessRuleException("Date of birth cannot be in the future");
        }
        return Period.between(dateOfBirth, targetDate).getYears();
    }

    @Override
    public EligibilityResult checkEligibility(LocalDate dateOfBirth, LocalDate startDate, int minEntryAge, int maxEntryAge) {
        int age = calculateAgeOnDate(dateOfBirth, startDate);

        if (age < minEntryAge) {
            return new EligibilityResult(
                    false,
                    String.format("Applicant age %d is below minimum entry age %d years for this policy", age, minEntryAge),
                    age
            );
        }
        if (age > maxEntryAge) {
            return new EligibilityResult(
                    false,
                    String.format("Applicant age %d exceeds maximum entry age %d years for this policy", age, maxEntryAge),
                    age
            );
        }

        return new EligibilityResult(
                true,
                String.format("Applicant is eligible (Age: %d years, allowed: %d-%d years)", age, minEntryAge, maxEntryAge),
                age
        );
    }
}
