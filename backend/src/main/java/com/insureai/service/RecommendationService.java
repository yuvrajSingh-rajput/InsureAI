package com.insureai.service;

import com.insureai.dto.request.RecommendationRequest;
import com.insureai.dto.response.RecommendationResponse;

public interface RecommendationService {

    RecommendationResponse generateRecommendations(RecommendationRequest request);

    RecommendationResponse getLatestRecommendations();
}
