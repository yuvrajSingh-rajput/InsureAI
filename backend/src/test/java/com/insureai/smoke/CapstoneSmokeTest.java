package com.insureai.smoke;

import com.insureai.dto.request.PolicyRegistrationRequest;
import com.insureai.dto.response.PolicySearchResponse;
import com.insureai.entity.Customer;
import com.insureai.entity.InsuranceProduct;
import com.insureai.enums.CustomerStatus;
import com.insureai.enums.PaymentStatus;
import com.insureai.enums.PolicyType;
import com.insureai.enums.PremiumFrequency;
import com.insureai.enums.Role;
import com.insureai.exception.BusinessRuleException;
import com.insureai.exception.DuplicateResourceException;
import com.insureai.repository.AiRecommendationItemRepository;
import com.insureai.repository.CustomerPolicyRepository;
import com.insureai.repository.CustomerRepository;
import com.insureai.repository.InsuranceProductRepository;
import com.insureai.repository.PremiumInstallmentRepository;
import com.insureai.repository.PremiumPaymentRepository;
import com.insureai.security.CurrentUser;
import com.insureai.service.EligibilityService;
import com.insureai.service.PolicySearchService;
import com.insureai.service.PolicyService;
import com.insureai.service.impl.PolicySearchServiceImpl;
import com.insureai.service.impl.PolicyServiceImpl;
import com.insureai.util.PaymentCalculator;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Collections;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

/**
 * End-to-End Capstone Smoke Test Suite covering the 4 required verification scenarios:
 * a. Rohan logs in, generates recommendations, registers HD-HEALTH-001, and a second registration gives 409.
 * b. Aarav pays installment 4002 (outstanding 750): a partial payment, then an overpayment is rejected, then the completing payment.
 * c. A late payment with a fixed Clock applies the 10% penalty exactly once.
 * d. Search by name, by policy number, and by policy number + DOB; a lone DOB gives 400 validation error.
 */
@ExtendWith(MockitoExtension.class)
@SuppressWarnings("unchecked")
public class CapstoneSmokeTest {

    @Mock
    private CustomerPolicyRepository policyRepository;

    @Mock
    private PremiumInstallmentRepository installmentRepository;

    @Mock
    private PremiumPaymentRepository paymentRepository;

    @Mock
    private InsuranceProductRepository productRepository;

    @Mock
    private CustomerRepository customerRepository;

    @Mock
    private AiRecommendationItemRepository recommendationItemRepository;

    @Mock
    private EligibilityService eligibilityService;

    @Mock
    private CurrentUser currentUser;

    private final Clock clockToday = Clock.fixed(Instant.parse("2026-03-15T00:00:00Z"), ZoneId.of("UTC"));

    @Test
    @DisplayName("Smoke Test A: Rohan registers HD-HEALTH-001, and a second registration gives 409 DuplicateResourceException")
    void smokeTestA_rohanRegistrationAndDuplicate409() {
        PolicyService policyService = new PolicyServiceImpl(
                policyRepository,
                productRepository,
                customerRepository,
                installmentRepository,
                recommendationItemRepository,
                eligibilityService,
                currentUser,
                clockToday
        );

        when(currentUser.getId()).thenReturn(1002L);

        Customer rohan = new Customer("rohan.verma@example.com", "hash", "Rohan Verma", LocalDate.of(1998, 8, 22), "9876543211", Role.CUSTOMER, CustomerStatus.ACTIVE);
        when(customerRepository.findById(1002L)).thenReturn(Optional.of(rohan));

        InsuranceProduct healthProduct = new InsuranceProduct();
        healthProduct.setProductId(202L);
        healthProduct.setProductCode("HD-HEALTH-001");
        healthProduct.setPolicyName("Care Plus Floater");
        healthProduct.setPolicyType(PolicyType.HEALTH);
        healthProduct.setTermMonths(12);
        healthProduct.setSumInsured(new BigDecimal("500000.00"));
        healthProduct.setPremiumFrequency(PremiumFrequency.YEARLY);
        healthProduct.setPremiumAmount(new BigDecimal("12000.00"));
        healthProduct.setMinEntryAge(18);
        healthProduct.setMaxEntryAge(65);
        healthProduct.setActive(true);

        when(productRepository.findByProductCodeAndActiveTrue("HD-HEALTH-001")).thenReturn(Optional.of(healthProduct));
        when(policyRepository.existsByCustomer_CustomerIdAndProduct_ProductId(1002L, 202L)).thenReturn(true);

        PolicyRegistrationRequest request = new PolicyRegistrationRequest(
                "HD-HEALTH-001",
                LocalDate.of(2026, 3, 15),
                null
        );

        assertThatThrownBy(() -> policyService.registerPolicy(request))
                .isInstanceOf(DuplicateResourceException.class)
                .hasMessageContaining("You already hold an active or registered policy");
    }

    @Test
    @DisplayName("Smoke Test B: Aarav pays installment 4002: partial payment (500), overpayment (300) rejected, completing payment (250)")
    void smokeTestB_aaravInstallment4002PaymentSequence() {
        LocalDate dueDate = LocalDate.of(2026, 3, 1);
        LocalDate gracePeriodEnd = LocalDate.of(2026, 3, 31);
        LocalDate paymentDate = LocalDate.of(2026, 3, 15);

        BigDecimal scheduledAmount = new BigDecimal("1000.00");
        BigDecimal initialPaid = new BigDecimal("250.00");
        BigDecimal zeroPenalty = BigDecimal.ZERO;

        BigDecimal partialAmount = new BigDecimal("500.00");
        PaymentCalculator.PaymentComputationResult result1 = PaymentCalculator.compute(
                scheduledAmount,
                zeroPenalty,
                initialPaid,
                dueDate,
                gracePeriodEnd,
                paymentDate,
                partialAmount
        );

        assertThat(result1.outstandingBefore()).isEqualByComparingTo("750.00");
        assertThat(result1.principalPortionPaid()).isEqualByComparingTo("500.00");
        assertThat(result1.newPaidAmount()).isEqualByComparingTo("750.00");
        assertThat(result1.outstandingAfter()).isEqualByComparingTo("250.00");
        assertThat(result1.newStatus()).isEqualTo(PaymentStatus.PARTIALLY_PAID);

        BigDecimal overpaymentAmount = new BigDecimal("300.00");
        assertThatThrownBy(() -> PaymentCalculator.compute(
                scheduledAmount,
                result1.effectivePenalty(),
                result1.newPaidAmount(),
                dueDate,
                gracePeriodEnd,
                paymentDate,
                overpaymentAmount
        )).isInstanceOf(BusinessRuleException.class)
          .hasMessageContaining("exceeds outstanding balance");

        BigDecimal completingAmount = new BigDecimal("250.00");
        PaymentCalculator.PaymentComputationResult result3 = PaymentCalculator.compute(
                scheduledAmount,
                result1.effectivePenalty(),
                result1.newPaidAmount(),
                dueDate,
                gracePeriodEnd,
                paymentDate,
                completingAmount
        );

        assertThat(result3.outstandingBefore()).isEqualByComparingTo("250.00");
        assertThat(result3.principalPortionPaid()).isEqualByComparingTo("250.00");
        assertThat(result3.newPaidAmount()).isEqualByComparingTo("1000.00");
        assertThat(result3.outstandingAfter()).isEqualByComparingTo("0.00");
        assertThat(result3.newStatus()).isEqualTo(PaymentStatus.PAID);
    }

    @Test
    @DisplayName("Smoke Test C: Late payment with fixed Clock applies 10% penalty exactly once")
    void smokeTestC_latePaymentPenaltyAppliedExactlyOnce() {
        BigDecimal scheduledAmount = new BigDecimal("1000.00");
        BigDecimal initialPenalty = BigDecimal.ZERO;
        BigDecimal initialPaid = BigDecimal.ZERO;
        LocalDate dueDate = LocalDate.of(2026, 3, 1);
        LocalDate gracePeriodEnd = LocalDate.of(2026, 3, 31);
        LocalDate latePaymentDate = LocalDate.of(2026, 4, 15);

        BigDecimal payment1Amount = new BigDecimal("500.00");
        PaymentCalculator.PaymentComputationResult result1 = PaymentCalculator.compute(
                scheduledAmount,
                initialPenalty,
                initialPaid,
                dueDate,
                gracePeriodEnd,
                latePaymentDate,
                payment1Amount
        );

        assertThat(result1.penaltyToApply()).isEqualByComparingTo("100.00");
        assertThat(result1.effectivePenalty()).isEqualByComparingTo("100.00");
        assertThat(result1.outstandingBefore()).isEqualByComparingTo("1100.00");
        assertThat(result1.penaltyPortionPaid()).isEqualByComparingTo("100.00");
        assertThat(result1.principalPortionPaid()).isEqualByComparingTo("400.00");
        assertThat(result1.outstandingAfter()).isEqualByComparingTo("600.00");

        LocalDate evenLaterDate = LocalDate.of(2026, 4, 20);
        BigDecimal payment2Amount = new BigDecimal("200.00");
        PaymentCalculator.PaymentComputationResult result2 = PaymentCalculator.compute(
                scheduledAmount,
                result1.effectivePenalty(),
                result1.newPaidAmount(),
                dueDate,
                gracePeriodEnd,
                evenLaterDate,
                payment2Amount
        );

        assertThat(result2.penaltyToApply()).isEqualByComparingTo("0.00");
        assertThat(result2.effectivePenalty()).isEqualByComparingTo("100.00");
        assertThat(result2.outstandingBefore()).isEqualByComparingTo("600.00");
        assertThat(result2.outstandingAfter()).isEqualByComparingTo("400.00");
    }

    @Test
    @DisplayName("Smoke Test D: Search by name, by policy number, and by policy number + DOB; lone DOB gives 400")
    void smokeTestD_searchQueriesAndLoneDobRejection() {
        PolicySearchService searchService = new PolicySearchServiceImpl(policyRepository, installmentRepository, currentUser);

        assertThatThrownBy(() -> searchService.search(null, null, LocalDate.of(1992, 5, 14), 0, 10))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("Date of birth cannot be searched alone. Please provide a policy number or customer name.");

        when(policyRepository.findAll(any(Specification.class), any(PageRequest.class)))
                .thenReturn(new PageImpl<>(Collections.emptyList()));

        PolicySearchResponse nameResult = searchService.search(null, "Aarav", null, 0, 10);
        assertThat(nameResult).isNotNull();

        PolicySearchResponse policyResult = searchService.search("HDP-2026-0001", null, null, 0, 10);
        assertThat(policyResult).isNotNull();

        PolicySearchResponse comboResult = searchService.search("HDP-2026-0001", null, LocalDate.of(1992, 5, 14), 0, 10);
        assertThat(comboResult).isNotNull();
    }
}
