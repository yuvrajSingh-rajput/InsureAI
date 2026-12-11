package com.insureai.dto.response;

import com.insureai.enums.ClaimStatus;
import com.insureai.enums.DocumentStatus;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;

public record ClaimDetailResponse(
    Long claimId,
    String claimNumber,
    String policyNumber,
    String policyName,
    String policyType,
    Long customerId,
    String customerName,
    String customerEmail,
    LocalDate claimDate,
    BigDecimal claimAmount,
    BigDecimal sumInsured,
    LocalDate startDate,
    LocalDate maturityDate,
    String description,
    DocumentStatus documentStatus,
    ClaimStatus claimStatus,
    OffsetDateTime submittedAt,
    ClaimAssessmentResponse assessment,
    ClaimDecisionResponse decision,
    List<String> reasons
) {}
