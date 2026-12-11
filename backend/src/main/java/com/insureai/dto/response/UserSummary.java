package com.insureai.dto.response;

import java.time.LocalDate;

public record UserSummary(
        Long id,
        String fullName,
        String email,
        String role,
        LocalDate dateOfBirth,
        String phone
) {}
