package com.insureai.mapper;

import com.insureai.dto.response.RecommendationResponse;
import com.insureai.entity.AiRecommendationItem;
import com.insureai.util.TermFormatter;

public final class RecommendationMapper {

    private RecommendationMapper() {}

    public static RecommendationResponse.RecommendationItemDto toItemDto(AiRecommendationItem item) {
        return new RecommendationResponse.RecommendationItemDto(
                item.getRecommendationItemId(),
                item.getProduct().getProductCode(),
                item.getProduct().getPolicyName(),
                item.getProduct().getPolicyType(),
                item.getProduct().getTermMonths(),
                TermFormatter.formatTermLabel(item.getProduct().getTermMonths()),
                item.getProduct().getPremiumFrequency(),
                item.getProduct().getPremiumAmount(),
                item.getProduct().getSumInsured(),
                item.getRankOrder(),
                item.getRecommendationReason(),
                item.getSuitability()
        );
    }
}
