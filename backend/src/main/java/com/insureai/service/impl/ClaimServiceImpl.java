package com.insureai.service.impl;

import com.insureai.dto.request.ClaimDecisionRequest;
import com.insureai.dto.request.ClaimSubmissionRequest;
import com.insureai.dto.response.ClaimAssessmentResponse;
import com.insureai.dto.response.ClaimDecisionResponse;
import com.insureai.dto.response.ClaimDetailResponse;
import com.insureai.dto.response.ClaimEligibilityResult;
import com.insureai.dto.response.ClaimSubmissionResponse;
import com.insureai.dto.response.ClaimSummaryResponse;
import com.insureai.entity.ClaimAssessment;
import com.insureai.entity.ClaimDecision;
import com.insureai.entity.CustomerPolicy;
import com.insureai.entity.InsuranceClaim;
import com.insureai.entity.PremiumInstallment;
import com.insureai.entity.PremiumPayment;
import com.insureai.enums.ClaimStatus;
import com.insureai.enums.DocumentStatus;
import com.insureai.exception.BusinessRuleException;
import com.insureai.exception.ResourceNotFoundException;
import com.insureai.mapper.ClaimMapper;
import com.insureai.repository.ClaimAssessmentRepository;
import com.insureai.repository.ClaimDecisionRepository;
import com.insureai.repository.CustomerPolicyRepository;
import com.insureai.repository.InsuranceClaimRepository;
import com.insureai.repository.PremiumInstallmentRepository;
import com.insureai.repository.PremiumPaymentRepository;
import com.insureai.security.CurrentUser;
import com.insureai.service.ClaimAiAdvisor;
import com.insureai.service.ClaimEligibilityEngine;
import com.insureai.service.ClaimService;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
public class ClaimServiceImpl implements ClaimService {

    private final InsuranceClaimRepository claimRepository;
    private final ClaimAssessmentRepository assessmentRepository;
    private final ClaimDecisionRepository decisionRepository;
    private final CustomerPolicyRepository policyRepository;
    private final PremiumInstallmentRepository installmentRepository;
    private final PremiumPaymentRepository paymentRepository;
    private final ClaimEligibilityEngine eligibilityEngine;
    private final ClaimAiAdvisor aiAdvisor;
    private final CurrentUser currentUser;
    private final Clock clock;

    public ClaimServiceImpl(
            InsuranceClaimRepository claimRepository,
            ClaimAssessmentRepository assessmentRepository,
            ClaimDecisionRepository decisionRepository,
            CustomerPolicyRepository policyRepository,
            PremiumInstallmentRepository installmentRepository,
            PremiumPaymentRepository paymentRepository,
            ClaimEligibilityEngine eligibilityEngine,
            ClaimAiAdvisor aiAdvisor,
            CurrentUser currentUser,
            Clock clock
    ) {
        this.claimRepository = claimRepository;
        this.assessmentRepository = assessmentRepository;
        this.decisionRepository = decisionRepository;
        this.policyRepository = policyRepository;
        this.installmentRepository = installmentRepository;
        this.paymentRepository = paymentRepository;
        this.eligibilityEngine = eligibilityEngine;
        this.aiAdvisor = aiAdvisor;
        this.currentUser = currentUser;
        this.clock = clock;
    }

    @Override
    @Transactional
    public ClaimSubmissionResponse submitClaim(ClaimSubmissionRequest request) {
        CustomerPolicy policy = policyRepository.findByPolicyNumber(request.policyNumber())
                .orElseThrow(() -> new ResourceNotFoundException("Policy not found with number: " + request.policyNumber()));

        if (!currentUser.isAgent() && (currentUser.getId() == null || !policy.getCustomer().getCustomerId().equals(currentUser.getId()))) {
            throw new AccessDeniedException("You are not authorized to file a claim for policy " + request.policyNumber());
        }

        List<PremiumInstallment> installments = installmentRepository.findByPolicy_PolicyIdOrderByInstallmentNumberAsc(policy.getPolicyId());
        List<PremiumPayment> payments = paymentRepository.findPaymentHistoryByPolicyId(policy.getPolicyId());

        ClaimEligibilityResult eligibility = eligibilityEngine.evaluate(
                policy,
                installments,
                payments,
                request.claimDate(),
                request.claimAmount(),
                request.supportingDocumentsAvailable()
        );

        Long seqVal = claimRepository.getNextClaimSequenceValue();
        String claimNumber = "CLM-" + request.claimDate().getYear() + "-" + String.format("%04d", seqVal);

        ClaimAiAdvisor.AiAssessmentResult aiResult = aiAdvisor.assess(
                policy,
                request.claimDate(),
                request.claimAmount(),
                request.description(),
                request.supportingDocumentsAvailable(),
                eligibility
        );

        OffsetDateTime now = OffsetDateTime.now(clock);

        InsuranceClaim claim = new InsuranceClaim();
        claim.setClaimNumber(claimNumber);
        claim.setPolicy(policy);
        claim.setCustomer(policy.getCustomer());
        claim.setClaimDate(request.claimDate());
        claim.setClaimAmount(request.claimAmount());
        claim.setDescription(request.description());
        claim.setDocumentStatus(request.supportingDocumentsAvailable() ? DocumentStatus.AVAILABLE : DocumentStatus.NOT_AVAILABLE);
        claim.setClaimStatus(eligibility.derivedStatus());
        claim.setSubmittedAt(now);
        claim.setVersion(0L);
        InsuranceClaim savedClaim = claimRepository.save(claim);

        ClaimAssessment assessment = new ClaimAssessment();
        assessment.setClaim(savedClaim);
        assessment.setPremiumCompliance(eligibility.premiumCompliance() ? "COMPLIANT" : "NON_COMPLIANT");
        assessment.setPolicyValidity(eligibility.policyValid() ? "VALID" : "INVALID");
        assessment.setDocumentVerified(eligibility.documentsVerified());
        assessment.setAiSummary(aiResult.summary());
        assessment.setModelName(aiResult.modelName());
        assessment.setModelVersion(aiResult.modelVersion());
        assessment.setAiSource(aiResult.source());
        assessment.setAssessedAt(now);
        ClaimAssessment savedAssessment = assessmentRepository.save(assessment);

        ClaimAssessmentResponse assessmentResponse = ClaimMapper.toClaimAssessmentResponse(
                savedAssessment,
                eligibility.amountValid(),
                eligibility.reasons()
        );

        String message = switch (savedClaim.getClaimStatus()) {
            case PENDING_REVIEW -> "Claim submitted successfully and queued for agent verification.";
            case PENDING_DOCUMENTS -> "Claim registered. Supporting documents are required before review.";
            case REJECTED -> "Claim automatically rejected due to policy or payment eligibility criteria.";
            case APPROVED -> "Claim approved.";
        };

        return new ClaimSubmissionResponse(
                savedClaim.getClaimId(),
                savedClaim.getClaimNumber(),
                policy.getPolicyNumber(),
                policy.getProduct().getPolicyName(),
                savedClaim.getClaimDate(),
                savedClaim.getClaimAmount(),
                savedClaim.getClaimStatus(),
                savedClaim.getDocumentStatus(),
                savedClaim.getSubmittedAt(),
                assessmentResponse,
                null,
                eligibility.reasons(),
                message
        );
    }

    @Override
    @Transactional(readOnly = true)
    public List<ClaimSummaryResponse> getMyClaims() {
        List<InsuranceClaim> claims;
        if (currentUser.isAgent()) {
            claims = claimRepository.findAll(Sort.by(Sort.Direction.DESC, "submittedAt"));
        } else {
            Long customerId = currentUser.getId();
            claims = (customerId != null)
                    ? claimRepository.findByCustomerCustomerIdOrderBySubmittedAtDesc(customerId)
                    : List.of();
        }

        return claims.stream()
                .map(claim -> ClaimMapper.toClaimSummaryResponse(
                        claim,
                        assessmentRepository.findByClaimClaimId(claim.getClaimId()),
                        decisionRepository.findByClaimClaimId(claim.getClaimId())
                ))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ClaimSummaryResponse> getPendingReviewClaims() {
        if (!currentUser.isAgent()) {
            throw new AccessDeniedException("Only processing agents can access the claims review queue");
        }
        return claimRepository.findByClaimStatusOrderBySubmittedAtDesc(ClaimStatus.PENDING_REVIEW).stream()
                .map(claim -> ClaimMapper.toClaimSummaryResponse(
                        claim,
                        assessmentRepository.findByClaimClaimId(claim.getClaimId()),
                        decisionRepository.findByClaimClaimId(claim.getClaimId())
                ))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public ClaimDetailResponse getClaimByNumber(String claimNumber) {
        InsuranceClaim claim = claimRepository.findByClaimNumber(claimNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Claim not found with identifier: " + claimNumber));

        if (!currentUser.isAgent() && (currentUser.getId() == null || !claim.getCustomer().getCustomerId().equals(currentUser.getId()))) {
            throw new AccessDeniedException("Access denied to claim " + claimNumber);
        }

        Optional<ClaimAssessment> assessmentOpt = assessmentRepository.findByClaimClaimId(claim.getClaimId());
        Optional<ClaimDecision> decisionOpt = decisionRepository.findByClaimClaimId(claim.getClaimId());

        List<String> reasons = new ArrayList<>();
        ClaimAssessmentResponse assessmentResp = assessmentOpt.map(a -> {
            boolean premComp = "COMPLIANT".equalsIgnoreCase(a.getPremiumCompliance());
            boolean polVal = "VALID".equalsIgnoreCase(a.getPolicyValidity());
            if (!polVal) reasons.add("Policy validity check: Invalid or outside coverage term");
            if (!premComp) reasons.add("Premium compliance check: Outstanding premium arrears");
            if (!Boolean.TRUE.equals(a.getDocumentVerified())) reasons.add("Document verification: Missing documentation");
            return ClaimMapper.toClaimAssessmentResponse(a, true, reasons);
        }).orElse(null);

        ClaimDecisionResponse decisionResp = decisionOpt
                .map(d -> ClaimMapper.toClaimDecisionResponse(d, claim.getClaimNumber(), "Adjudication completed"))
                .orElse(null);

        return new ClaimDetailResponse(
                claim.getClaimId(),
                claim.getClaimNumber(),
                claim.getPolicy().getPolicyNumber(),
                claim.getPolicy().getProduct().getPolicyName(),
                claim.getPolicy().getProduct().getPolicyType().name(),
                claim.getCustomer().getCustomerId(),
                claim.getCustomer().getFullName(),
                claim.getCustomer().getEmail(),
                claim.getClaimDate(),
                claim.getClaimAmount(),
                claim.getPolicy().getSumInsured(),
                claim.getPolicy().getStartDate(),
                claim.getPolicy().getMaturityDate(),
                claim.getDescription(),
                claim.getDocumentStatus(),
                claim.getClaimStatus(),
                claim.getSubmittedAt(),
                assessmentResp,
                decisionResp,
                reasons
        );
    }

    @Override
    @Transactional
    public ClaimDecisionResponse processDecision(String claimNumber, ClaimDecisionRequest request) {
        if (!currentUser.isAgent()) {
            throw new AccessDeniedException("Only processing agents can adjudicate claims");
        }

        InsuranceClaim claim = claimRepository.findByClaimNumber(claimNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Claim not found with identifier: " + claimNumber));

        if (claim.getClaimStatus() != ClaimStatus.PENDING_REVIEW) {
            throw new BusinessRuleException("Claim " + claimNumber + " is not in PENDING_REVIEW status (current: " + claim.getClaimStatus() + ")");
        }

        ClaimStatus targetStatus = ClaimStatus.valueOf(request.finalStatus());

        if (targetStatus == ClaimStatus.APPROVED) {
            CustomerPolicy policy = claim.getPolicy();
            List<PremiumInstallment> installments = installmentRepository.findByPolicy_PolicyIdOrderByInstallmentNumberAsc(policy.getPolicyId());
            List<PremiumPayment> payments = paymentRepository.findPaymentHistoryByPolicyId(policy.getPolicyId());

            ClaimEligibilityResult recheck = eligibilityEngine.evaluate(
                    policy,
                    installments,
                    payments,
                    claim.getClaimDate(),
                    claim.getClaimAmount(),
                    claim.getDocumentStatus() == DocumentStatus.AVAILABLE
            );

            if (recheck.derivedStatus() != ClaimStatus.PENDING_REVIEW) {
                throw new BusinessRuleException("Claim cannot be approved. Deterministic rule re-check failed: " + String.join("; ", recheck.reasons()));
            }
        }

        claim.setClaimStatus(targetStatus);
        claimRepository.save(claim);

        OffsetDateTime now = OffsetDateTime.now(clock);
        String agentId = currentUser.getEmail() != null ? currentUser.getEmail() : "AGENT";

        ClaimDecision decision = new ClaimDecision();
        decision.setClaim(claim);
        decision.setFinalStatus(targetStatus);
        decision.setDecisionReasons(request.decisionReasons());
        decision.setProcessingUserId(agentId);
        decision.setDecisionTimestamp(now);
        ClaimDecision savedDecision = decisionRepository.save(decision);

        return ClaimMapper.toClaimDecisionResponse(
                savedDecision,
                claim.getClaimNumber(),
                "Claim successfully " + targetStatus.name().toLowerCase()
        );
    }
}
