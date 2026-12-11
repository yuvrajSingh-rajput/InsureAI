package com.insureai.dto.response;

import com.insureai.enums.ClaimStatus;
import com.insureai.enums.DocumentStatus;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;

public record ClaimSubmissionResponse(
    Long claimId,
    String claimNumber,
    String policyNumber,
    String policyName,
    LocalDate claimDate,
    BigDecimal claimAmount,
    ClaimStatus claimStatus,
    DocumentStatus documentStatus,
    OffsetDateTime submittedAt,
    ClaimAssessmentResponse assessment,
    ClaimDecisionResponse decision,
    List<String> reasons,
    String message
) {}
