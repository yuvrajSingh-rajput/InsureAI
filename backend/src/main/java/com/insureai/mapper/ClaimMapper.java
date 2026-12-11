package com.insureai.mapper;

import com.insureai.dto.response.ClaimAssessmentResponse;
import com.insureai.dto.response.ClaimDecisionResponse;
import com.insureai.dto.response.ClaimSummaryResponse;
import com.insureai.entity.ClaimAssessment;
import com.insureai.entity.ClaimDecision;
import com.insureai.entity.InsuranceClaim;

import java.util.List;
import java.util.Optional;

public final class ClaimMapper {

    private ClaimMapper() {}

    public static ClaimSummaryResponse toClaimSummaryResponse(
            InsuranceClaim claim,
            Optional<ClaimAssessment> assessmentOpt,
            Optional<ClaimDecision> decisionOpt) {
        return new ClaimSummaryResponse(
                claim.getClaimId(),
                claim.getClaimNumber(),
                claim.getPolicy().getPolicyNumber(),
                claim.getPolicy().getProduct().getPolicyName(),
                claim.getCustomer().getCustomerId(),
                claim.getCustomer().getFullName(),
                claim.getClaimDate(),
                claim.getClaimAmount(),
                claim.getDocumentStatus(),
                claim.getClaimStatus(),
                claim.getSubmittedAt(),
                assessmentOpt.map(ClaimAssessment::getAiSummary).orElse(null),
                assessmentOpt.map(ClaimAssessment::getAiSource).orElse(null),
                decisionOpt.map(ClaimDecision::getDecisionReasons).orElse(null)
        );
    }

    public static ClaimAssessmentResponse toClaimAssessmentResponse(
            ClaimAssessment assessment,
            boolean amountValid,
            List<String> reasons) {
        return new ClaimAssessmentResponse(
                assessment.getAssessmentId(),
                assessment.getPremiumCompliance(),
                assessment.getPolicyValidity(),
                Boolean.TRUE.equals(assessment.getDocumentVerified()),
                amountValid,
                assessment.getAiSummary(),
                assessment.getModelName(),
                assessment.getModelVersion(),
                assessment.getAiSource(),
                assessment.getAssessedAt(),
                reasons
        );
    }

    public static ClaimDecisionResponse toClaimDecisionResponse(
            ClaimDecision decision,
            String claimNumber,
            String message) {
        return new ClaimDecisionResponse(
                decision.getDecisionId(),
                claimNumber,
                decision.getFinalStatus().name(),
                decision.getDecisionReasons(),
                decision.getProcessingUserId(),
                decision.getDecisionTimestamp(),
                message
        );
    }
}
