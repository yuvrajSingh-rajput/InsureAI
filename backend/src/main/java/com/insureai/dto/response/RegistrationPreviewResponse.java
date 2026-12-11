package com.insureai.dto.response;

import com.insureai.enums.PolicyType;
import com.insureai.enums.PremiumFrequency;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record RegistrationPreviewResponse(
        String customerFullName,
        String customerEmail,
        LocalDate customerDateOfBirth,
        String customerPhone,
        String productCode,
        String policyName,
        PolicyType policyType,
        Integer termMonths,
        String termLabel,
        PremiumFrequency premiumFrequency,
        BigDecimal premiumAmount,
        BigDecimal sumInsured,
        Integer minEntryAge,
        Integer maxEntryAge,
        LocalDate startDate,
        LocalDate maturityDate,
        BigDecimal totalPremiumPayable,
        int installmentCount,
        List<InstallmentPreviewItem> schedulePreview,
        EligibilityDto eligibility
) {
    public record InstallmentPreviewItem(
            int installmentNumber,
            LocalDate dueDate,
            LocalDate gracePeriodEndDate,
            BigDecimal scheduledAmount
    ) {}

    public record EligibilityDto(
            boolean isEligible,
            String message,
            int calculatedAge
    ) {}
}
