package com.insureai.controller;

import com.insureai.dto.request.RecommendationRequest;
import com.insureai.dto.response.RecommendationResponse;
import com.insureai.service.RecommendationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/recommendations")
@Tag(name = "AI Recommendations", description = "AI-powered policy recommendations with 100% deterministic fallback (FR-2)")
public class RecommendationController {

    private final RecommendationService recommendationService;

    public RecommendationController(RecommendationService recommendationService) {
        this.recommendationService = recommendationService;
    }

    @PostMapping
    @Operation(summary = "Generate policy recommendations", description = "Filters eligible products, requests AI ranking, post-validates against catalog, and falls back gracefully")
    public ResponseEntity<RecommendationResponse> generateRecommendations(@Valid @RequestBody(required = false) RecommendationRequest request) {
        RecommendationRequest req = (request != null) ? request : new RecommendationRequest(null, null, null, null);
        RecommendationResponse response = recommendationService.generateRecommendations(req);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/latest")
    @Operation(summary = "Get the latest recommendation result for current customer")
    public ResponseEntity<RecommendationResponse> getLatestRecommendations() {
        RecommendationResponse response = recommendationService.getLatestRecommendations();
        return ResponseEntity.ok(response);
    }
}
