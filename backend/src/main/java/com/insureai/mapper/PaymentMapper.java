package com.insureai.mapper;

import com.insureai.dto.response.PaymentHistoryResponse;
import com.insureai.entity.PremiumPayment;

public final class PaymentMapper {

    private PaymentMapper() {}

    public static PaymentHistoryResponse toPaymentHistoryResponse(PremiumPayment payment) {
        return new PaymentHistoryResponse(
                payment.getPaymentId(),
                payment.getTransactionReference(),
                payment.getInstallment().getInstallmentNumber(),
                payment.getPaymentDate(),
                payment.getAmountPaid(),
                payment.getPenaltyAmount(),
                payment.getPaymentMethod(),
                payment.getCreatedAt()
        );
    }
}
