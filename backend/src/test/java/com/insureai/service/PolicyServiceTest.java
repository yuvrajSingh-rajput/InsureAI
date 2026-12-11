package com.insureai.service;

import com.insureai.dto.request.PolicyRegistrationRequest;
import com.insureai.dto.response.MyPolicyResponse;
import com.insureai.dto.response.PolicyRegistrationResponse;
import com.insureai.dto.response.RegistrationPreviewResponse;
import com.insureai.entity.Customer;
import com.insureai.entity.CustomerPolicy;
import com.insureai.entity.InsuranceProduct;
import com.insureai.enums.CustomerStatus;
import com.insureai.enums.PolicyStatus;
import com.insureai.enums.PolicyType;
import com.insureai.enums.PremiumFrequency;
import com.insureai.enums.Role;
import com.insureai.exception.BusinessRuleException;
import com.insureai.exception.DuplicateResourceException;
import com.insureai.exception.ResourceNotFoundException;
import com.insureai.repository.AiRecommendationItemRepository;
import com.insureai.repository.CustomerPolicyRepository;
import com.insureai.repository.CustomerRepository;
import com.insureai.repository.InsuranceProductRepository;
import com.insureai.repository.PremiumInstallmentRepository;
import com.insureai.security.CurrentUser;
import com.insureai.service.impl.EligibilityServiceImpl;
import com.insureai.service.impl.PolicyServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PolicyServiceTest {

    @Mock
    private CustomerPolicyRepository policyRepository;

    @Mock
    private InsuranceProductRepository productRepository;

    @Mock
    private CustomerRepository customerRepository;

    @Mock
    private PremiumInstallmentRepository installmentRepository;

    @Mock
    private AiRecommendationItemRepository recommendationItemRepository;

    private EligibilityService eligibilityService = new EligibilityServiceImpl();

    private Long mockCurrentUserId = 1001L;
    private CurrentUser currentUser;
    private Clock fixedClock;
    private PolicyService policyService;

    private Customer demoCustomer;
    private InsuranceProduct sampleProduct;

    @BeforeEach
    void setUp() {
        fixedClock = Clock.fixed(Instant.parse("2026-11-26T12:00:00Z"), ZoneId.of("UTC"));
        currentUser = new CurrentUser() {
            @Override
            public Long getId() {
                return mockCurrentUserId;
            }

            @Override
            public boolean isAgent() {
                return false;
            }
        };

        demoCustomer = new Customer(
                "aarav.sharma@example.com",
                "hash",
                "Aarav Sharma",
                LocalDate.of(1990, 4, 15),
                "9876501001",
                Role.CUSTOMER,
                CustomerStatus.ACTIVE
        );
        demoCustomer.setCustomerId(1001L);

        sampleProduct = new InsuranceProduct();
        sampleProduct.setProductId(203L);
        sampleProduct.setProductCode("HD-SAV-001");
        sampleProduct.setPolicyName("HealthDekho Smart Savings");
        sampleProduct.setPolicyType(PolicyType.SAVINGS);
        sampleProduct.setTermMonths(120);
        sampleProduct.setPremiumFrequency(PremiumFrequency.QUARTERLY);
        sampleProduct.setPremiumAmount(new BigDecimal("7500.00"));
        sampleProduct.setSumInsured(new BigDecimal("1500000.00"));
        sampleProduct.setMinEntryAge(21);
        sampleProduct.setMaxEntryAge(55);
        sampleProduct.setActive(true);

        policyService = new PolicyServiceImpl(
                policyRepository,
                productRepository,
                customerRepository,
                installmentRepository,
                recommendationItemRepository,
                eligibilityService,
                currentUser,
                fixedClock
        );
    }

    @Test
    @DisplayName("getMyPolicies returns all 10 dashboard fields for current user's policies")
    void getMyPoliciesSuccess() {
        CustomerPolicy policy = new CustomerPolicy();
        policy.setPolicyNumber("HDP-2026-0001");
        policy.setProduct(sampleProduct);
        policy.setStartDate(LocalDate.of(2026, 11, 20));
        policy.setMaturityDate(LocalDate.of(2046, 11, 19));
        policy.setPremiumFrequency(PremiumFrequency.MONTHLY);
        policy.setPremiumAmount(new BigDecimal("1250.00"));
        policy.setSumInsured(new BigDecimal("5000000.00"));
        policy.setTotalPremiumPayable(new BigDecimal("300000.00"));
        policy.setStatus(PolicyStatus.ACTIVE);

        when(policyRepository.findByCustomerIdWithProduct(1001L)).thenReturn(List.of(policy));

        List<MyPolicyResponse> myPolicies = policyService.getMyPolicies();

        assertThat(myPolicies).hasSize(1);
        var p = myPolicies.get(0);
        assertThat(p.policyNumber()).isEqualTo("HDP-2026-0001");
        assertThat(p.policyName()).isEqualTo("HealthDekho Smart Savings");
        assertThat(p.policyType()).isEqualTo(PolicyType.SAVINGS);
        assertThat(p.termMonths()).isEqualTo(120);
        assertThat(p.termLabel()).isEqualTo("10 years");
        assertThat(p.startDate()).isEqualTo(LocalDate.of(2026, 11, 20));
        assertThat(p.maturityDate()).isEqualTo(LocalDate.of(2046, 11, 19));
        assertThat(p.premiumFrequency()).isEqualTo(PremiumFrequency.MONTHLY);
        assertThat(p.premiumAmount()).isEqualByComparingTo(new BigDecimal("1250.00"));
        assertThat(p.sumInsured()).isEqualByComparingTo(new BigDecimal("5000000.00"));
        assertThat(p.totalPremiumPayable()).isEqualByComparingTo(new BigDecimal("300000.00"));
        assertThat(p.status()).isEqualTo(PolicyStatus.ACTIVE);
    }

    @Test
    @DisplayName("getRegistrationPreview calculates term, 40 quarterly installments, and total ₹300,000")
    void previewCalculations() {
        when(customerRepository.findById(1001L)).thenReturn(Optional.of(demoCustomer));
        when(productRepository.findByProductCodeAndActiveTrue("HD-SAV-001")).thenReturn(Optional.of(sampleProduct));
        when(policyRepository.existsByCustomer_CustomerIdAndProduct_ProductId(1001L, 203L)).thenReturn(false);

        RegistrationPreviewResponse preview = policyService.getRegistrationPreview("HD-SAV-001", null);

        assertThat(preview).isNotNull();
        assertThat(preview.productCode()).isEqualTo("HD-SAV-001");
        assertThat(preview.installmentCount()).isEqualTo(40);
        assertThat(preview.premiumAmount()).isEqualTo(new BigDecimal("7500.00"));
        assertThat(preview.totalPremiumPayable()).isEqualTo(new BigDecimal("300000.00"));
        assertThat(preview.startDate()).isEqualTo(LocalDate.of(2026, 11, 26));
        assertThat(preview.maturityDate()).isEqualTo(LocalDate.of(2036, 11, 25));
        assertThat(preview.eligibility().isEligible()).isTrue();
    }

    @Test
    @DisplayName("getRegistrationPreview rejects start date in the past with BusinessRuleException")
    void previewRejectsPastDate() {
        when(customerRepository.findById(1001L)).thenReturn(Optional.of(demoCustomer));
        when(productRepository.findByProductCodeAndActiveTrue("HD-SAV-001")).thenReturn(Optional.of(sampleProduct));

        LocalDate pastDate = LocalDate.of(2026, 11, 25);
        assertThatThrownBy(() -> policyService.getRegistrationPreview("HD-SAV-001", pastDate))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("Policy start date must be between today and 30 days");
    }

    @Test
    @DisplayName("registerPolicy generates unique HDP-YYYY-XXXX policy number and creates all 40 installments")
    void registerPolicySuccess() {
        when(customerRepository.findById(1001L)).thenReturn(Optional.of(demoCustomer));
        when(productRepository.findByProductCodeAndActiveTrue("HD-SAV-001")).thenReturn(Optional.of(sampleProduct));
        when(policyRepository.existsByCustomer_CustomerIdAndProduct_ProductId(1001L, 203L)).thenReturn(false);
        when(policyRepository.getNextPolicyNumberSequence()).thenReturn(42L);
        when(policyRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        PolicyRegistrationRequest req = new PolicyRegistrationRequest("HD-SAV-001", LocalDate.of(2026, 11, 26), null);
        PolicyRegistrationResponse response = policyService.registerPolicy(req);

        assertThat(response).isNotNull();
        assertThat(response.policyNumber()).isEqualTo("HDP-2026-0042");
        assertThat(response.installmentCount()).isEqualTo(40);
        assertThat(response.totalPremiumPayable()).isEqualTo(new BigDecimal("300000.00"));
    }

    @Test
    @DisplayName("registerPolicy prevents duplicate registration for already registered product")
    void registerPolicyDuplicateRejection() {
        when(customerRepository.findById(1001L)).thenReturn(Optional.of(demoCustomer));
        when(productRepository.findByProductCodeAndActiveTrue("HD-SAV-001")).thenReturn(Optional.of(sampleProduct));
        when(policyRepository.existsByCustomer_CustomerIdAndProduct_ProductId(1001L, 203L)).thenReturn(true);

        PolicyRegistrationRequest req = new PolicyRegistrationRequest("HD-SAV-001", LocalDate.of(2026, 11, 26), null);
        assertThatThrownBy(() -> policyService.registerPolicy(req))
                .isInstanceOf(DuplicateResourceException.class)
                .hasMessageContaining("You already hold an active or registered policy");
    }

    @Test
    @DisplayName("getPolicyDetail rejects cross-customer access with ResourceNotFoundException")
    void getPolicyDetailCrossCustomerIsolation() {
        Customer otherCustomer = new Customer();
        otherCustomer.setCustomerId(9999L);

        CustomerPolicy otherPolicy = new CustomerPolicy();
        otherPolicy.setPolicyNumber("HDP-2026-9999");
        otherPolicy.setCustomer(otherCustomer);

        when(policyRepository.findByPolicyNumberWithDetails("HDP-2026-9999")).thenReturn(Optional.of(otherPolicy));

        assertThatThrownBy(() -> policyService.getPolicyDetail("HDP-2026-9999"))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Policy not found");
    }
}
