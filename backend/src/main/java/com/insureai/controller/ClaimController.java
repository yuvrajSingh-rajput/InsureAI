package com.insureai.controller;

import com.insureai.dto.request.ClaimDecisionRequest;
import com.insureai.dto.request.ClaimSubmissionRequest;
import com.insureai.dto.response.ClaimDecisionResponse;
import com.insureai.dto.response.ClaimDetailResponse;
import com.insureai.dto.response.ClaimSubmissionResponse;
import com.insureai.dto.response.ClaimSummaryResponse;
import com.insureai.service.ClaimService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/claims")
@Tag(name = "Claims", description = "Insurance Claims Registration, Deterministic Rule Assessment, and Adjudication")
public class ClaimController {

    private final ClaimService claimService;

    public ClaimController(ClaimService claimService) {
        this.claimService = claimService;
    }

    @PostMapping
    @Operation(summary = "Submit an insurance claim for real-time eligibility evaluation")
    public ResponseEntity<ClaimSubmissionResponse> submitClaim(@Valid @RequestBody ClaimSubmissionRequest request) {
        ClaimSubmissionResponse response = claimService.submitClaim(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/mine")
    @Operation(summary = "Get list of registered claims for the authenticated user")
    public ResponseEntity<List<ClaimSummaryResponse>> getMyClaims() {
        List<ClaimSummaryResponse> claims = claimService.getMyClaims();
        return ResponseEntity.ok(claims);
    }

    @GetMapping("/pending-review")
    @PreAuthorize("hasRole('AGENT')")
    @Operation(summary = "Get list of claims awaiting agent review")
    public ResponseEntity<List<ClaimSummaryResponse>> getPendingReviewClaims() {
        List<ClaimSummaryResponse> claims = claimService.getPendingReviewClaims();
        return ResponseEntity.ok(claims);
    }

    @GetMapping("/{claimNumber}")
    @Operation(summary = "Get detailed claim record with rule checks and AI summary")
    public ResponseEntity<ClaimDetailResponse> getClaimByNumber(@PathVariable String claimNumber) {
        ClaimDetailResponse response = claimService.getClaimByNumber(claimNumber);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{claimNumber}/decision")
    @PreAuthorize("hasRole('AGENT')")
    @Operation(summary = "Approve or reject a pending claim (Agent only)")
    public ResponseEntity<ClaimDecisionResponse> processDecision(
            @PathVariable String claimNumber,
            @Valid @RequestBody ClaimDecisionRequest request
    ) {
        ClaimDecisionResponse response = claimService.processDecision(claimNumber, request);
        return ResponseEntity.ok(response);
    }
}
