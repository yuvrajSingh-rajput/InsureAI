package com.insureai.service;

import com.insureai.dto.request.ClaimDecisionRequest;
import com.insureai.dto.request.ClaimSubmissionRequest;
import com.insureai.dto.response.ClaimDecisionResponse;
import com.insureai.dto.response.ClaimDetailResponse;
import com.insureai.dto.response.ClaimSubmissionResponse;
import com.insureai.dto.response.ClaimSummaryResponse;

import java.util.List;

public interface ClaimService {

    ClaimSubmissionResponse submitClaim(ClaimSubmissionRequest request);

    List<ClaimSummaryResponse> getMyClaims();

    List<ClaimSummaryResponse> getPendingReviewClaims();

    ClaimDetailResponse getClaimByNumber(String claimNumber);

    ClaimDecisionResponse processDecision(String claimNumber, ClaimDecisionRequest request);
}
