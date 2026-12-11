package com.insureai.dto.response;

import com.insureai.enums.PolicyStatus;

import java.math.BigDecimal;
import java.util.List;

public record PaymentExecutionResponse(
        String policyNumber,
        PolicyStatus policyStatus,
        BigDecimal totalPaidInTransaction,
        List<PaidInstallmentResult> results,
        List<String> transactionReferences,
        String message
) {
    public record PaidInstallmentResult(
            Long installmentId,
            int installmentNumber,
            String transactionReference,
            BigDecimal amountPaid,
            BigDecimal penaltyPortion,
            BigDecimal remainingOutstanding,
            String paymentStatus
    ) {}
}
