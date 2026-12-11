package com.insureai.dto.response;

import java.math.BigDecimal;

public record DashboardSummaryResponse(
        long activePolicies,
        BigDecimal totalSumInsured,
        BigDecimal totalPremiumPaid,
        BigDecimal totalPremiumRemaining,
        long overdueInstallments,
        NextDueInstallment nextDue
) {}
