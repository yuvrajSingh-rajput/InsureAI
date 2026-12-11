package com.insureai.dto.request;

import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record RecommendationRequest(
        @PastOrPresent(message = "Date of birth cannot be in the future")
        LocalDate dateOfBirth,

        @Size(max = 1000, message = "Insurance goals text must not exceed 1000 characters")
        String goals,

        @Positive(message = "Preferred term must be positive")
        Integer preferredTermMonths,

        String policyType
) {}
