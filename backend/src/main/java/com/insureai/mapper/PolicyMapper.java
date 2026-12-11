package com.insureai.mapper;

import com.insureai.dto.response.MyPolicyResponse;
import com.insureai.dto.response.PolicyDetailResponse;
import com.insureai.dto.response.PolicySearchResponse;
import com.insureai.dto.response.RegistrationPreviewResponse;
import com.insureai.entity.CustomerPolicy;
import com.insureai.entity.PremiumInstallment;
import com.insureai.enums.PaymentStatus;
import com.insureai.util.PremiumScheduleGenerator;
import com.insureai.util.TermFormatter;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;

public final class PolicyMapper {

    private PolicyMapper() {}

    public static MyPolicyResponse toMyPolicyResponse(CustomerPolicy policy) {
        return new MyPolicyResponse(
                policy.getPolicyNumber(),
                policy.getProduct().getPolicyName(),
                policy.getProduct().getPolicyType(),
                policy.getProduct().getTermMonths(),
                TermFormatter.formatTermLabel(policy.getProduct().getTermMonths()),
                policy.getStartDate(),
                policy.getMaturityDate(),
                policy.getPremiumFrequency(),
                policy.getPremiumAmount(),
                policy.getSumInsured(),
                policy.getTotalPremiumPayable(),
                policy.getStatus()
        );
    }

    public static RegistrationPreviewResponse.InstallmentPreviewItem toInstallmentPreviewItem(
            PremiumScheduleGenerator.InstallmentDraft draft) {
        return new RegistrationPreviewResponse.InstallmentPreviewItem(
                draft.installmentNumber(),
                draft.dueDate(),
                draft.gracePeriodEndDate(),
                draft.scheduledAmount()
        );
    }

    public static PolicyDetailResponse.InstallmentDetail toInstallmentDetail(
            PremiumInstallment installment, LocalDate today) {
        BigDecimal outstanding = installment.getScheduledAmount()
                .add(installment.getPenaltyAmount())
                .subtract(installment.getPaidAmount());

        PaymentStatus effectiveStatus;
        if (outstanding.compareTo(BigDecimal.ZERO) == 0) {
            effectiveStatus = PaymentStatus.PAID;
        } else if (today.isAfter(installment.getGracePeriodEndDate())) {
            effectiveStatus = PaymentStatus.OVERDUE;
        } else if (installment.getPaidAmount().compareTo(BigDecimal.ZERO) > 0) {
            effectiveStatus = PaymentStatus.PARTIALLY_PAID;
        } else {
            effectiveStatus = PaymentStatus.PENDING;
        }

        boolean payable = outstanding.compareTo(BigDecimal.ZERO) > 0;

        BigDecimal penaltyIfPaidToday = BigDecimal.ZERO;
        if (payable
                && today.isAfter(installment.getGracePeriodEndDate())
                && installment.getPenaltyAmount().compareTo(BigDecimal.ZERO) == 0) {
            BigDecimal unpaidScheduled = installment.getScheduledAmount().subtract(installment.getPaidAmount());
            if (unpaidScheduled.compareTo(BigDecimal.ZERO) > 0) {
                penaltyIfPaidToday = unpaidScheduled.multiply(new BigDecimal("0.10")).setScale(2, RoundingMode.HALF_UP);
            }
        }

        return new PolicyDetailResponse.InstallmentDetail(
                installment.getInstallmentId(),
                installment.getInstallmentNumber(),
                installment.getBillingPeriod(),
                installment.getDueDate(),
                installment.getGracePeriodEndDate(),
                installment.getScheduledAmount(),
                installment.getPenaltyAmount(),
                installment.getPaidAmount(),
                outstanding,
                installment.getPaymentStatus(),
                effectiveStatus,
                payable,
                penaltyIfPaidToday
        );
    }

    public static PolicySearchResponse.PolicySearchResultItem toPolicySearchResultItem(
            CustomerPolicy policy, BigDecimal paid, BigDecimal remaining) {
        return new PolicySearchResponse.PolicySearchResultItem(
                policy.getPolicyNumber(),
                policy.getCustomer().getFullName(),
                policy.getCustomer().getDateOfBirth(),
                policy.getProduct().getPolicyName(),
                policy.getProduct().getPolicyType(),
                policy.getStartDate(),
                policy.getMaturityDate(),
                policy.getTotalPremiumPayable(),
                policy.getStatus(),
                paid,
                remaining
        );
    }
}
