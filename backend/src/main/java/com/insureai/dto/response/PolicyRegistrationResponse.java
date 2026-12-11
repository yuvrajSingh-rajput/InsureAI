package com.insureai.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;

public record PolicyRegistrationResponse(
        String policyNumber,
        String policyName,
        LocalDate startDate,
        LocalDate maturityDate,
        BigDecimal totalPremiumPayable,
        int installmentCount,
        String message
) {}
