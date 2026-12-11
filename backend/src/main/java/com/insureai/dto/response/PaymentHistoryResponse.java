package com.insureai.dto.response;

import com.insureai.enums.PaymentMethod;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;

public record PaymentHistoryResponse(
        Long paymentId,
        String transactionReference,
        int installmentNumber,
        LocalDate paymentDate,
        BigDecimal amountPaid,
        BigDecimal penaltyAmount,
        PaymentMethod paymentMethod,
        OffsetDateTime createdAt
) {}
