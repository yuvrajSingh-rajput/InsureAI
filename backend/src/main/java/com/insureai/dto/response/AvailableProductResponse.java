package com.insureai.dto.response;

import com.insureai.enums.PolicyType;
import com.insureai.enums.PremiumFrequency;

import java.math.BigDecimal;

public record AvailableProductResponse(
        String productCode,
        String policyName,
        PolicyType policyType,
        Integer termMonths,
        String termLabel,
        BigDecimal sumInsured,
        PremiumFrequency premiumFrequency,
        BigDecimal premiumAmount,
        String description,
        Integer minEntryAge,
        Integer maxEntryAge
) {}
