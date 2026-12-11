package com.insureai.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record ClaimSubmissionRequest(
    @NotBlank(message = "Policy number is mandatory")
    String policyNumber,

    @NotNull(message = "Claim date is mandatory")
    LocalDate claimDate,

    @NotNull(message = "Claim amount is mandatory")
    @DecimalMin(value = "0.01", message = "Claim amount must be strictly positive")
    BigDecimal claimAmount,

    @NotBlank(message = "Description is mandatory")
    @Size(min = 10, max = 1000, message = "Description must be between 10 and 1000 characters")
    String description,

    boolean supportingDocumentsAvailable
) {}
