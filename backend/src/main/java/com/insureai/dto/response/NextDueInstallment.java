package com.insureai.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;

public record NextDueInstallment(
        String policyNumber,
        LocalDate dueDate,
        BigDecimal amountDue
) {}
