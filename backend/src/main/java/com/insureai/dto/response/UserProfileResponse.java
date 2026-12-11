package com.insureai.dto.response;

import java.time.LocalDate;

public record UserProfileResponse(
        Long customerId,
        String fullName,
        String email,
        LocalDate dateOfBirth,
        String phone,
        String role
) {}
