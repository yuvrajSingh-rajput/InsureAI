package com.insureai.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record PolicyRegistrationRequest(
        @NotBlank(message = "Product code is required")
        String productCode,

        @NotNull(message = "Start date is required")
        LocalDate startDate,

        Long recommendationItemId
) {}
