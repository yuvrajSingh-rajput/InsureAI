package com.insureai.dto.response;

import java.util.List;

public record AiRecommendationPlan(List<AiPlanItem> recommendations) {

    public record AiPlanItem(
            String productCode,
            String reason,
            String suitability
    ) {}
}
