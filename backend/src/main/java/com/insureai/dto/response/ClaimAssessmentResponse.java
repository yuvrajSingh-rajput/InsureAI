package com.insureai.dto.response;

import java.time.OffsetDateTime;
import java.util.List;

public record ClaimAssessmentResponse(
    Long assessmentId,
    String premiumCompliance,
    String policyValidity,
    boolean documentVerified,
    boolean amountValid,
    String aiSummary,
    String modelName,
    String modelVersion,
    String aiSource,
    OffsetDateTime assessedAt,
    List<String> reasons
) {}
