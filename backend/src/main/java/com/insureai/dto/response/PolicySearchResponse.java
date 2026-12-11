package com.insureai.dto.response;

import com.insureai.enums.PolicyStatus;
import com.insureai.enums.PolicyType;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public record PolicySearchResponse(
        List<PolicySearchResultItem> content,
        int page,
        int size,
        long totalElements,
        int totalPages,
        Map<String, Long> statusSummary,
        String message
) {
    public record PolicySearchResultItem(
            String policyNumber,
            String customerName,
            LocalDate dateOfBirth,
            String policyName,
            PolicyType policyType,
            LocalDate startDate,
            LocalDate maturityDate,
            BigDecimal totalPremiumPayable,
            PolicyStatus status,
            BigDecimal totalPremiumPaid,
            BigDecimal remainingPremium
    ) {}
}
