package com.insureai.service.impl;

import com.insureai.dto.request.PolicyRegistrationRequest;
import com.insureai.dto.response.DashboardSummaryResponse;
import com.insureai.dto.response.MyPolicyResponse;
import com.insureai.dto.response.NextDueInstallment;
import com.insureai.dto.response.PolicyDetailResponse;
import com.insureai.dto.response.PolicyRegistrationResponse;
import com.insureai.dto.response.RegistrationPreviewResponse;
import com.insureai.entity.Customer;
import com.insureai.entity.CustomerPolicy;
import com.insureai.entity.InsuranceProduct;
import com.insureai.entity.PremiumInstallment;
import com.insureai.enums.PaymentStatus;
import com.insureai.enums.PolicyStatus;
import com.insureai.exception.BusinessRuleException;
import com.insureai.exception.DuplicateResourceException;
import com.insureai.exception.ResourceNotFoundException;
import com.insureai.mapper.PolicyMapper;
import com.insureai.repository.AiRecommendationItemRepository;
import com.insureai.repository.CustomerPolicyRepository;
import com.insureai.repository.CustomerRepository;
import com.insureai.repository.InsuranceProductRepository;
import com.insureai.repository.PremiumInstallmentRepository;
import com.insureai.security.CurrentUser;
import com.insureai.service.EligibilityService;
import com.insureai.service.PolicyService;
import com.insureai.util.PolicyDateCalculator;
import com.insureai.util.PremiumCalculator;
import com.insureai.util.PremiumScheduleGenerator;
import com.insureai.util.TermFormatter;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
public class PolicyServiceImpl implements PolicyService {

    private final CustomerPolicyRepository policyRepository;
    private final InsuranceProductRepository productRepository;
    private final CustomerRepository customerRepository;
    private final PremiumInstallmentRepository installmentRepository;
    private final AiRecommendationItemRepository recommendationItemRepository;
    private final EligibilityService eligibilityService;
    private final CurrentUser currentUser;
    private final Clock clock;

    public PolicyServiceImpl(CustomerPolicyRepository policyRepository,
                             InsuranceProductRepository productRepository,
                             CustomerRepository customerRepository,
                             PremiumInstallmentRepository installmentRepository,
                             AiRecommendationItemRepository recommendationItemRepository,
                             EligibilityService eligibilityService,
                             CurrentUser currentUser,
                             Clock clock) {
        this.policyRepository = policyRepository;
        this.productRepository = productRepository;
        this.customerRepository = customerRepository;
        this.installmentRepository = installmentRepository;
        this.recommendationItemRepository = recommendationItemRepository;
        this.eligibilityService = eligibilityService;
        this.currentUser = currentUser;
        this.clock = clock;
    }

    @Override
    @Transactional(readOnly = true)
    public List<MyPolicyResponse> getMyPolicies() {
        Long customerId = currentUser.getId();
        List<CustomerPolicy> policies = policyRepository.findByCustomerIdWithProduct(customerId);

        return policies.stream()
                .map(PolicyMapper::toMyPolicyResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public DashboardSummaryResponse getDashboardSummary() {
        Long customerId = currentUser.getId();
        LocalDate today = LocalDate.now(clock);

        List<CustomerPolicy> policies = policyRepository.findByCustomerIdWithProduct(customerId);
        long activePolicies = policies.stream()
                .filter(p -> p.getStatus() == PolicyStatus.ACTIVE)
                .count();

        BigDecimal totalSumInsured = policies.stream()
                .filter(p -> p.getStatus() == PolicyStatus.ACTIVE)
                .map(CustomerPolicy::getSumInsured)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<Long> policyIds = policies.stream().map(CustomerPolicy::getPolicyId).toList();
        List<PremiumInstallment> installments = policyIds.isEmpty() ? List.of() : installmentRepository.findByPolicyIds(policyIds);

        BigDecimal totalPaid = installments.stream()
                .map(PremiumInstallment::getPaidAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalPayableWithPenalty = installments.stream()
                .map(i -> i.getScheduledAmount().add(i.getPenaltyAmount()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalRemaining = totalPayableWithPenalty.subtract(totalPaid).max(BigDecimal.ZERO);

        long overdueCount = installments.stream()
                .filter(i -> {
                    BigDecimal outstanding = i.getScheduledAmount().add(i.getPenaltyAmount()).subtract(i.getPaidAmount());
                    return outstanding.compareTo(BigDecimal.ZERO) > 0 && today.isAfter(i.getGracePeriodEndDate());
                })
                .count();

        NextDueInstallment nextDue = installments.stream()
                .filter(i -> {
                    BigDecimal outstanding = i.getScheduledAmount().add(i.getPenaltyAmount()).subtract(i.getPaidAmount());
                    return outstanding.compareTo(BigDecimal.ZERO) > 0 && !i.getDueDate().isBefore(today);
                })
                .min(Comparator.comparing(PremiumInstallment::getDueDate))
                .map(i -> new NextDueInstallment(
                        i.getPolicy().getPolicyNumber(),
                        i.getDueDate(),
                        i.getScheduledAmount().add(i.getPenaltyAmount()).subtract(i.getPaidAmount())
                ))
                .orElse(null);

        return new DashboardSummaryResponse(
                activePolicies,
                totalSumInsured,
                totalPaid,
                totalRemaining,
                overdueCount,
                nextDue
        );
    }

    @Override
    @Transactional(readOnly = true)
    public RegistrationPreviewResponse getRegistrationPreview(String productCode, LocalDate requestedStartDate) {
        Long customerId = currentUser.getId();
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));

        InsuranceProduct product = productRepository.findByProductCodeAndActiveTrue(productCode)
                .orElseThrow(() -> new ResourceNotFoundException("Active product not found with code: " + productCode));

        LocalDate today = LocalDate.now(clock);
        LocalDate startDate = (requestedStartDate != null) ? requestedStartDate : today;

        if (startDate.isBefore(today) || startDate.isAfter(today.plusDays(30))) {
            throw new BusinessRuleException("Policy start date must be between today and 30 days from today");
        }

        LocalDate maturityDate = PolicyDateCalculator.calculateMaturityDate(startDate, product.getTermMonths());
        int count = PremiumCalculator.calculateInstallmentCount(product.getTermMonths(), product.getPremiumFrequency().getFreqMonths());
        BigDecimal totalPremium = PremiumCalculator.calculateTotalPremiumPayable(product.getPremiumAmount(), count);

        boolean alreadyRegistered = policyRepository.existsByCustomer_CustomerIdAndProduct_ProductId(customerId, product.getProductId());

        EligibilityService.EligibilityResult eligibility;
        if (alreadyRegistered) {
            eligibility = new EligibilityService.EligibilityResult(false, "You already hold an active or registered policy for product: " + product.getPolicyName(), 0);
        } else {
            eligibility = eligibilityService.checkEligibility(
                    customer.getDateOfBirth(),
                    startDate,
                    product.getMinEntryAge(),
                    product.getMaxEntryAge()
            );
        }

        List<PremiumScheduleGenerator.InstallmentDraft> schedule = PremiumScheduleGenerator.generateSchedule(
                startDate,
                product.getTermMonths(),
                product.getPremiumFrequency().getFreqMonths(),
                product.getPremiumAmount()
        );

        List<RegistrationPreviewResponse.InstallmentPreviewItem> previewItems = schedule.stream()
                .limit(3)
                .map(PolicyMapper::toInstallmentPreviewItem)
                .toList();

        return new RegistrationPreviewResponse(
                customer.getFullName(),
                customer.getEmail(),
                customer.getDateOfBirth(),
                customer.getPhone(),
                product.getProductCode(),
                product.getPolicyName(),
                product.getPolicyType(),
                product.getTermMonths(),
                TermFormatter.formatTermLabel(product.getTermMonths()),
                product.getPremiumFrequency(),
                product.getPremiumAmount(),
                product.getSumInsured(),
                product.getMinEntryAge(),
                product.getMaxEntryAge(),
                startDate,
                maturityDate,
                totalPremium,
                count,
                previewItems,
                new RegistrationPreviewResponse.EligibilityDto(eligibility.isEligible(), eligibility.message(), eligibility.calculatedAge())
        );
    }

    @Override
    @Transactional
    public PolicyRegistrationResponse registerPolicy(PolicyRegistrationRequest request) {
        Long customerId = currentUser.getId();
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));

        InsuranceProduct product = productRepository.findByProductCodeAndActiveTrue(request.productCode())
                .orElseThrow(() -> new ResourceNotFoundException("Active product not found: " + request.productCode()));

        LocalDate today = LocalDate.now(clock);
        if (request.startDate().isBefore(today) || request.startDate().isAfter(today.plusDays(30))) {
            throw new BusinessRuleException("Policy start date must be between today and 30 days from today");
        }

        if (policyRepository.existsByCustomer_CustomerIdAndProduct_ProductId(customerId, product.getProductId())) {
            throw new DuplicateResourceException("You already hold an active or registered policy for product: " + product.getPolicyName());
        }

        EligibilityService.EligibilityResult eligibility = eligibilityService.checkEligibility(
                customer.getDateOfBirth(),
                request.startDate(),
                product.getMinEntryAge(),
                product.getMaxEntryAge()
        );

        if (!eligibility.isEligible()) {
            throw new BusinessRuleException(eligibility.message());
        }

        LocalDate maturityDate = PolicyDateCalculator.calculateMaturityDate(request.startDate(), product.getTermMonths());
        int count = PremiumCalculator.calculateInstallmentCount(product.getTermMonths(), product.getPremiumFrequency().getFreqMonths());
        BigDecimal totalPremium = PremiumCalculator.calculateTotalPremiumPayable(product.getPremiumAmount(), count);

        Long seq = policyRepository.getNextPolicyNumberSequence();
        String policyNumber = String.format("HDP-%d-%04d", request.startDate().getYear(), seq);

        CustomerPolicy policy = new CustomerPolicy();
        policy.setPolicyNumber(policyNumber);
        policy.setCustomer(customer);
        policy.setProduct(product);
        policy.setStartDate(request.startDate());
        policy.setMaturityDate(maturityDate);
        policy.setPremiumFrequency(product.getPremiumFrequency());
        policy.setPremiumAmount(product.getPremiumAmount());
        policy.setSumInsured(product.getSumInsured());
        policy.setTotalPremiumPayable(totalPremium);
        policy.setStatus(PolicyStatus.ACTIVE);

        CustomerPolicy savedPolicy = policyRepository.save(policy);

        List<PremiumScheduleGenerator.InstallmentDraft> drafts = PremiumScheduleGenerator.generateSchedule(
                request.startDate(),
                product.getTermMonths(),
                product.getPremiumFrequency().getFreqMonths(),
                product.getPremiumAmount()
        );

        List<PremiumInstallment> installments = new ArrayList<>(drafts.size());
        for (PremiumScheduleGenerator.InstallmentDraft draft : drafts) {
            PremiumInstallment installment = new PremiumInstallment();
            installment.setPolicy(savedPolicy);
            installment.setInstallmentNumber(draft.installmentNumber());
            installment.setDueDate(draft.dueDate());
            installment.setGracePeriodEndDate(draft.gracePeriodEndDate());
            installment.setScheduledAmount(draft.scheduledAmount());
            installment.setPenaltyAmount(BigDecimal.ZERO);
            installment.setPaidAmount(BigDecimal.ZERO);
            installment.setPaymentStatus(PaymentStatus.PENDING);
            installments.add(installment);
        }
        installmentRepository.saveAll(installments);

        if (request.recommendationItemId() != null) {
            recommendationItemRepository.findById(request.recommendationItemId())
                    .ifPresent(item -> {
                        if (item.getRequest().getCustomer().getCustomerId().equals(customerId)) {
                            item.setSelectedForRegistration(true);
                            recommendationItemRepository.save(item);
                        }
                    });
        }

        return new PolicyRegistrationResponse(
                savedPolicy.getPolicyNumber(),
                product.getPolicyName(),
                savedPolicy.getStartDate(),
                savedPolicy.getMaturityDate(),
                savedPolicy.getTotalPremiumPayable(),
                count,
                "Policy registered successfully! First installment is due on " + savedPolicy.getStartDate()
        );
    }

    @Override
    @Transactional(readOnly = true)
    public PolicyDetailResponse getPolicyDetail(String policyNumber) {
        CustomerPolicy policy = policyRepository.findByPolicyNumberWithDetails(policyNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Policy not found with number: " + policyNumber));

        Long currentCustomerId = currentUser.getId();
        if (!currentUser.isAgent() && !policy.getCustomer().getCustomerId().equals(currentCustomerId)) {
            throw new ResourceNotFoundException("Policy not found with number: " + policyNumber);
        }

        LocalDate today = LocalDate.now(clock);
        List<PremiumInstallment> installments = installmentRepository.findByPolicy_PolicyIdOrderByInstallmentNumberAsc(policy.getPolicyId());

        BigDecimal totalPaid = installments.stream().map(PremiumInstallment::getPaidAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalWithPenalty = installments.stream().map(i -> i.getScheduledAmount().add(i.getPenaltyAmount())).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalRemaining = totalWithPenalty.subtract(totalPaid).max(BigDecimal.ZERO);

        List<PolicyDetailResponse.InstallmentDetail> detailList = installments.stream()
                .map(i -> PolicyMapper.toInstallmentDetail(i, today))
                .toList();

        return new PolicyDetailResponse(
                policy.getPolicyNumber(),
                policy.getProduct().getPolicyName(),
                policy.getProduct().getPolicyType(),
                policy.getCustomer().getFullName(),
                policy.getCustomer().getEmail(),
                policy.getCustomer().getDateOfBirth(),
                policy.getStartDate(),
                policy.getMaturityDate(),
                policy.getPremiumFrequency(),
                policy.getPremiumAmount(),
                policy.getSumInsured(),
                policy.getTotalPremiumPayable(),
                totalPaid,
                totalRemaining,
                policy.getStatus(),
                detailList
        );
    }
}
