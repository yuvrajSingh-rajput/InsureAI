package com.insureai.dto.response;

import com.insureai.enums.ClaimStatus;
import com.insureai.enums.DocumentStatus;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;

public record ClaimSummaryResponse(
    Long claimId,
    String claimNumber,
    String policyNumber,
    String policyName,
    Long customerId,
    String customerName,
    LocalDate claimDate,
    BigDecimal claimAmount,
    DocumentStatus documentStatus,
    ClaimStatus claimStatus,
    OffsetDateTime submittedAt,
    String aiSummary,
    String aiSource,
    String decisionReasons
) {}
