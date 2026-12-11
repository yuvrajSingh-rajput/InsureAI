package com.insureai.dto.response;

import com.insureai.enums.PaymentStatus;
import com.insureai.enums.PolicyStatus;
import com.insureai.enums.PolicyType;
import com.insureai.enums.PremiumFrequency;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

public record PolicyDetailResponse(
        String policyNumber,
        String policyName,
        PolicyType policyType,
        String customerName,
        String customerEmail,
        LocalDate customerDateOfBirth,
        LocalDate startDate,
        LocalDate maturityDate,
        PremiumFrequency premiumFrequency,
        BigDecimal premiumAmount,
        BigDecimal sumInsured,
        BigDecimal totalPremiumPayable,
        BigDecimal totalPaid,
        BigDecimal totalRemaining,
        PolicyStatus status,
        List<InstallmentDetail> installments
) {
    public record InstallmentDetail(
            Long installmentId,
            int installmentNumber,
            YearMonth billingPeriod,
            LocalDate dueDate,
            LocalDate gracePeriodEndDate,
            BigDecimal scheduledAmount,
            BigDecimal penaltyAmount,
            BigDecimal paidAmount,
            BigDecimal outstandingAmount,
            PaymentStatus paymentStatus,
            PaymentStatus effectiveStatus,
            boolean payable,
            BigDecimal penaltyIfPaidToday
    ) {}
}
