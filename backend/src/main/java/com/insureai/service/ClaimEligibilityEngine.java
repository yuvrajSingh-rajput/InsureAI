package com.insureai.service;

import com.insureai.dto.response.ClaimEligibilityResult;
import com.insureai.entity.CustomerPolicy;
import com.insureai.entity.PremiumInstallment;
import com.insureai.entity.PremiumPayment;
import com.insureai.enums.ClaimStatus;
import com.insureai.enums.PolicyStatus;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

public class ClaimEligibilityEngine {

    private final Clock clock;

    public ClaimEligibilityEngine(Clock clock) {
        this.clock = clock;
    }

    public ClaimEligibilityResult evaluate(
            CustomerPolicy policy,
            List<PremiumInstallment> installments,
            List<PremiumPayment> payments,
            LocalDate claimDate,
            BigDecimal claimAmount,
            boolean documentsAvailable
    ) {
        List<String> reasons = new ArrayList<>();

        // 1. Policy Validity Check: active/fully_paid status & claim date in validity window
        boolean isStatusValid = policy.getStatus() == PolicyStatus.ACTIVE || policy.getStatus() == PolicyStatus.FULLY_PAID;
        boolean isDateInWindow = !claimDate.isBefore(policy.getStartDate()) && !claimDate.isAfter(policy.getMaturityDate());
        boolean policyValid = isStatusValid && isDateInWindow;
        if (!policyValid) {
            reasons.add("Claim date " + claimDate + " falls outside valid policy coverage term ("
                    + policy.getStartDate() + " to " + policy.getMaturityDate() + ") or policy is not active.");
        }

        // 2. Financial Threshold: positive and <= sum insured
        boolean amountValid = claimAmount.compareTo(BigDecimal.ZERO) > 0
                && claimAmount.compareTo(policy.getSumInsured()) <= 0;
        if (!amountValid) {
            reasons.add("Claim amount " + claimAmount + " is non-positive or exceeds policy sum insured " + policy.getSumInsured() + ".");
        }

        // 3. Premium Compliance as of claimDate
        Map<Long, BigDecimal> paymentsAsOfClaimDate = payments.stream()
                .filter(p -> !p.getPaymentDate().isAfter(claimDate))
                .collect(Collectors.groupingBy(
                        p -> p.getInstallment().getInstallmentId(),
                        Collectors.reducing(BigDecimal.ZERO, PremiumPayment::getAmountPaid, BigDecimal::add)
                ));

        boolean premiumCompliant = installments.stream()
                .filter(i -> !i.getDueDate().isAfter(claimDate))
                .allMatch(i -> {
                    BigDecimal paidAsOfClaim = paymentsAsOfClaimDate.getOrDefault(i.getInstallmentId(), BigDecimal.ZERO);
                    return paidAsOfClaim.compareTo(i.getScheduledAmount()) >= 0;
                });

        if (!premiumCompliant) {
            reasons.add("Unpaid or partially paid premium installments exist due on or before claim date " + claimDate + ".");
        }

        // 4. Payment Default Check as of claimDate
        boolean zeroDefault = installments.stream()
                .filter(i -> i.getGracePeriodEndDate().isBefore(claimDate))
                .allMatch(i -> {
                    BigDecimal paidAsOfClaim = paymentsAsOfClaimDate.getOrDefault(i.getInstallmentId(), BigDecimal.ZERO);
                    return paidAsOfClaim.compareTo(i.getScheduledAmount()) >= 0;
                });

        if (!zeroDefault) {
            reasons.add("Policy has premium installment(s) in default past grace period as of claim date " + claimDate + ".");
        }

        // 5. Outcome Mapping Hierarchy (Java 21 switch expression)
        record EvaluationState(boolean docs, boolean valid, boolean amount, boolean compliance, boolean zeroDef) {}
        EvaluationState state = new EvaluationState(documentsAvailable, policyValid, amountValid, premiumCompliant, zeroDefault);

        ClaimStatus derivedStatus = switch (state) {
            case EvaluationState s when !s.docs() -> ClaimStatus.PENDING_DOCUMENTS;
            case EvaluationState s when !s.valid() || !s.amount() || !s.compliance() || !s.zeroDef() -> ClaimStatus.REJECTED;
            default -> ClaimStatus.PENDING_REVIEW;
        };

        if (derivedStatus == ClaimStatus.PENDING_DOCUMENTS && reasons.isEmpty()) {
            reasons.add("Mandatory supporting claim documents have not been marked available.");
        } else if (derivedStatus == ClaimStatus.PENDING_REVIEW) {
            reasons.add("All deterministic policy, payment, and document criteria satisfied.");
        }

        return new ClaimEligibilityResult(
                policyValid,
                amountValid,
                premiumCompliant,
                zeroDefault,
                documentsAvailable,
                derivedStatus,
                reasons
        );
    }
}
