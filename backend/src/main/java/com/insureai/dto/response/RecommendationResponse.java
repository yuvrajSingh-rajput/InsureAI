package com.insureai.dto.response;

import com.insureai.enums.GenerationSource;
import com.insureai.enums.PolicyType;
import com.insureai.enums.PremiumFrequency;
import com.insureai.enums.Suitability;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

public record RecommendationResponse(
        Long requestId,
        GenerationSource source,
        int calculatedAge,
        OffsetDateTime requestedAt,
        List<RecommendationItemDto> recommendations,
        String message,
        String modelName
) {
    public RecommendationResponse(
            Long requestId,
            GenerationSource source,
            int calculatedAge,
            OffsetDateTime requestedAt,
            List<RecommendationItemDto> recommendations,
            String message) {
        this(requestId, source, calculatedAge, requestedAt, recommendations, message, null);
    }

    public record RecommendationItemDto(
            Long recommendationItemId,
            String productCode,
            String policyName,
            PolicyType policyType,
            Integer termMonths,
            String termLabel,
            PremiumFrequency premiumFrequency,
            BigDecimal premiumAmount,
            BigDecimal sumInsured,
            int rankOrder,
            String recommendationReason,
            Suitability suitability
    ) {}
}
