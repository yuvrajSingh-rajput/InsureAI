package com.insureai.dto.response;

import java.time.OffsetDateTime;

public record ClaimDecisionResponse(
    Long decisionId,
    String claimNumber,
    String finalStatus,
    String decisionReasons,
    String processingUserId,
    OffsetDateTime decisionTimestamp,
    String message
) {}
