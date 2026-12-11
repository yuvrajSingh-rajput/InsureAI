package com.insureai.dto.request;

import com.insureai.enums.PaymentMethod;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;
import java.util.List;

public record MakePaymentRequest(
        @NotNull(message = "Payment method is required")
        PaymentMethod paymentMethod,

        @NotEmpty(message = "At least one installment payment is required")
        @Valid
        List<InstallmentPaymentItem> payments
) {
    public record InstallmentPaymentItem(
            @NotNull(message = "Installment ID is required")
            Long installmentId,

            @NotNull(message = "Payment amount is required")
            @Positive(message = "Payment amount must be greater than zero")
            BigDecimal amount
    ) {}
}
