package com.insureai.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ClaimDecisionRequest(
    @NotNull(message = "Final status is required")
    @Pattern(regexp = "APPROVED|REJECTED", message = "Final status must be APPROVED or REJECTED")
    String finalStatus,

    @NotBlank(message = "Decision reasons are required")
    @Size(min = 5, max = 1000, message = "Decision reasons must be between 5 and 1000 characters")
    String decisionReasons
) {}
