package com.insureai.util;

import com.insureai.enums.PaymentStatus;
import com.insureai.exception.BusinessRuleException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;

public final class PaymentCalculator {

    private PaymentCalculator() {}

    public record PaymentComputationResult(
            BigDecimal penaltyToApply,
            BigDecimal effectivePenalty,
            BigDecimal outstandingBefore,
            BigDecimal penaltyPortionPaid,
            BigDecimal principalPortionPaid,
            BigDecimal newPaidAmount,
            BigDecimal outstandingAfter,
            PaymentStatus newStatus
    ) {}

    public static PaymentComputationResult compute(
            BigDecimal scheduledAmount,
            BigDecimal currentPenaltyAmount,
            BigDecimal currentPaidAmount,
            LocalDate dueDate,
            LocalDate gracePeriodEndDate,
            LocalDate paymentDate,
            BigDecimal requestedAmount) {

        if (requestedAmount == null || requestedAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Payment amount must be strictly positive");
        }

        BigDecimal penalty = currentPenaltyAmount != null ? currentPenaltyAmount : BigDecimal.ZERO;
        BigDecimal paid = currentPaidAmount != null ? currentPaidAmount : BigDecimal.ZERO;

        BigDecimal penaltyToApply = BigDecimal.ZERO;
        if (paymentDate.isAfter(gracePeriodEndDate) && penalty.compareTo(BigDecimal.ZERO) == 0) {
            BigDecimal unpaidScheduled = scheduledAmount.subtract(paid).max(BigDecimal.ZERO);
            if (unpaidScheduled.compareTo(BigDecimal.ZERO) > 0) {
                penaltyToApply = unpaidScheduled.multiply(new BigDecimal("0.10")).setScale(2, RoundingMode.HALF_UP);
            }
        }

        BigDecimal effectivePenalty = penalty.add(penaltyToApply);
        BigDecimal totalPayable = scheduledAmount.add(effectivePenalty);
        BigDecimal outstandingBefore = totalPayable.subtract(paid).max(BigDecimal.ZERO);

        if (requestedAmount.compareTo(outstandingBefore) > 0) {
            throw new BusinessRuleException(String.format(
                    "Payment amount ₹%s exceeds outstanding balance of ₹%s",
                    requestedAmount.toPlainString(), outstandingBefore.toPlainString()));
        }

        // Settle penalty first, then principal
        BigDecimal penaltySettledAlready = paid.min(effectivePenalty);
        BigDecimal remainingPenalty = effectivePenalty.subtract(penaltySettledAlready).max(BigDecimal.ZERO);

        BigDecimal penaltyPortionPaid = requestedAmount.min(remainingPenalty);
        BigDecimal principalPortionPaid = requestedAmount.subtract(penaltyPortionPaid);

        BigDecimal newPaidAmount = paid.add(requestedAmount);
        BigDecimal outstandingAfter = totalPayable.subtract(newPaidAmount).max(BigDecimal.ZERO);

        PaymentStatus newStatus = switch (outstandingAfter.compareTo(BigDecimal.ZERO)) {
            case 0 -> PaymentStatus.PAID;
            default -> (newPaidAmount.compareTo(BigDecimal.ZERO) > 0) ? PaymentStatus.PARTIALLY_PAID : PaymentStatus.PENDING;
        };

        return new PaymentComputationResult(
                penaltyToApply,
                effectivePenalty,
                outstandingBefore,
                penaltyPortionPaid,
                principalPortionPaid,
                newPaidAmount,
                outstandingAfter,
                newStatus
        );
    }
}
