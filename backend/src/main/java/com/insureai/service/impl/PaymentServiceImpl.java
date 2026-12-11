package com.insureai.service.impl;

import com.insureai.dto.request.MakePaymentRequest;
import com.insureai.dto.response.PaymentExecutionResponse;
import com.insureai.dto.response.PaymentHistoryResponse;
import com.insureai.entity.CustomerPolicy;
import com.insureai.entity.PremiumInstallment;
import com.insureai.entity.PremiumPayment;
import com.insureai.enums.PaymentStatus;
import com.insureai.enums.PolicyStatus;
import com.insureai.exception.DuplicateResourceException;
import com.insureai.exception.ResourceNotFoundException;
import com.insureai.mapper.PaymentMapper;
import com.insureai.repository.CustomerPolicyRepository;
import com.insureai.repository.PremiumInstallmentRepository;
import com.insureai.repository.PremiumPaymentRepository;
import com.insureai.security.CurrentUser;
import com.insureai.service.PaymentService;
import com.insureai.util.PaymentCalculator;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.*;

@Service
public class PaymentServiceImpl implements PaymentService {

    private final CustomerPolicyRepository policyRepository;
    private final PremiumInstallmentRepository installmentRepository;
    private final PremiumPaymentRepository paymentRepository;
    private final CurrentUser currentUser;
    private final Clock clock;

    public PaymentServiceImpl(CustomerPolicyRepository policyRepository,
                              PremiumInstallmentRepository installmentRepository,
                              PremiumPaymentRepository paymentRepository,
                              CurrentUser currentUser,
                              Clock clock) {
        this.policyRepository = policyRepository;
        this.installmentRepository = installmentRepository;
        this.paymentRepository = paymentRepository;
        this.currentUser = currentUser;
        this.clock = clock;
    }

    @Override
    @Transactional
    public PaymentExecutionResponse processPayment(String policyNumber, MakePaymentRequest request) {
        CustomerPolicy policy = policyRepository.findByPolicyNumberWithDetails(policyNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Policy not found with number: " + policyNumber));

        Long currentCustomerId = currentUser.getId();
        if (!currentUser.isAgent() && !policy.getCustomer().getCustomerId().equals(currentCustomerId)) {
            throw new ResourceNotFoundException("Policy not found with number: " + policyNumber);
        }

        // Validate no duplicate installment IDs in request
        Set<Long> seenIds = new HashSet<>();
        for (MakePaymentRequest.InstallmentPaymentItem item : request.payments()) {
            if (!seenIds.add(item.installmentId())) {
                throw new IllegalArgumentException("Duplicate installment ID in payment request: " + item.installmentId());
            }
        }

        // Acquire PESSIMISTIC_WRITE locks sorted ascending by ID to eliminate deadlocks
        List<Long> requestedIds = request.payments().stream()
                .map(MakePaymentRequest.InstallmentPaymentItem::installmentId)
                .sorted()
                .toList();

        List<PremiumInstallment> lockedInstallments = installmentRepository.findByIdInWithPessimisticWriteLock(requestedIds);
        Map<Long, PremiumInstallment> installmentMap = new HashMap<>();
        for (PremiumInstallment pi : lockedInstallments) {
            installmentMap.put(pi.getInstallmentId(), pi);
        }

        LocalDate today = LocalDate.now(clock);
        List<PaymentExecutionResponse.PaidInstallmentResult> results = new ArrayList<>();
        List<String> txnRefs = new ArrayList<>();
        BigDecimal totalPaid = BigDecimal.ZERO;

        for (MakePaymentRequest.InstallmentPaymentItem item : request.payments()) {
            PremiumInstallment installment = installmentMap.get(item.installmentId());
            if (installment == null || !installment.getPolicy().getPolicyId().equals(policy.getPolicyId())) {
                throw new ResourceNotFoundException("Installment ID " + item.installmentId() + " does not belong to policy " + policyNumber);
            }

            if (installment.getPaymentStatus() == PaymentStatus.PAID) {
                throw new DuplicateResourceException("Installment #" + installment.getInstallmentNumber() + " is already fully paid");
            }

            PaymentCalculator.PaymentComputationResult comp = PaymentCalculator.compute(
                    installment.getScheduledAmount(),
                    installment.getPenaltyAmount(),
                    installment.getPaidAmount(),
                    installment.getDueDate(),
                    installment.getGracePeriodEndDate(),
                    today,
                    item.amount()
            );

            Long txnSeq = paymentRepository.getNextTransactionRefSequence();
            String txnRef = String.format("TXN-HD-%06d", txnSeq);
            txnRefs.add(txnRef);

            PremiumPayment payment = new PremiumPayment(
                    installment,
                    txnRef,
                    today,
                    item.amount(),
                    comp.penaltyPortionPaid(),
                    request.paymentMethod()
            );
            paymentRepository.save(payment);

            installment.setPenaltyAmount(comp.effectivePenalty());
            installment.setPaidAmount(comp.newPaidAmount());
            installment.setPaymentStatus(comp.newStatus());
            installmentRepository.save(installment);

            totalPaid = totalPaid.add(item.amount());
            results.add(new PaymentExecutionResponse.PaidInstallmentResult(
                    installment.getInstallmentId(),
                    installment.getInstallmentNumber(),
                    txnRef,
                    item.amount(),
                    comp.penaltyPortionPaid(),
                    comp.outstandingAfter(),
                    comp.newStatus().name()
            ));
        }

        // Check if all installments for policy are now PAID
        List<PremiumInstallment> allInstallments = installmentRepository.findByPolicy_PolicyIdOrderByInstallmentNumberAsc(policy.getPolicyId());
        boolean allPaid = allInstallments.stream().allMatch(i -> i.getPaymentStatus() == PaymentStatus.PAID);
        if (allPaid) {
            policy.setStatus(PolicyStatus.FULLY_PAID);
            policyRepository.save(policy);
        }

        return new PaymentExecutionResponse(
                policy.getPolicyNumber(),
                policy.getStatus(),
                totalPaid,
                results,
                txnRefs,
                String.format("Payment of ₹%s processed successfully across %d installment(s)", totalPaid.toPlainString(), results.size())
        );
    }

    @Override
    @Transactional(readOnly = true)
    public List<PaymentHistoryResponse> getPaymentHistory(String policyNumber) {
        CustomerPolicy policy = policyRepository.findByPolicyNumberWithDetails(policyNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Policy not found with number: " + policyNumber));

        Long currentCustomerId = currentUser.getId();
        if (!currentUser.isAgent() && !policy.getCustomer().getCustomerId().equals(currentCustomerId)) {
            throw new ResourceNotFoundException("Policy not found with number: " + policyNumber);
        }

        List<PremiumPayment> history = paymentRepository.findPaymentHistoryByPolicyId(policy.getPolicyId());

        return history.stream()
                .map(PaymentMapper::toPaymentHistoryResponse)
                .toList();
    }
}
