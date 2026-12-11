package com.insureai.dto.response;

import com.insureai.enums.PolicyStatus;
import com.insureai.enums.PolicyType;
import com.insureai.enums.PremiumFrequency;

import java.math.BigDecimal;
import java.time.LocalDate;

public record MyPolicyResponse(
        String policyNumber,
        String policyName,
        PolicyType policyType,
        Integer termMonths,
        String termLabel,
        LocalDate startDate,
        LocalDate maturityDate,
        PremiumFrequency premiumFrequency,
        BigDecimal premiumAmount,
        BigDecimal sumInsured,
        BigDecimal totalPremiumPayable,
        PolicyStatus status
) {}
