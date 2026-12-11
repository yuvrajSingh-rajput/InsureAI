package com.insureai.service;

import com.insureai.dto.response.PolicySearchResponse;
import com.insureai.entity.Customer;
import com.insureai.entity.CustomerPolicy;
import com.insureai.entity.InsuranceProduct;
import com.insureai.entity.PremiumInstallment;
import com.insureai.enums.PolicyStatus;
import com.insureai.enums.PolicyType;
import com.insureai.repository.CustomerPolicyRepository;
import com.insureai.repository.PremiumInstallmentRepository;
import com.insureai.security.CurrentUser;
import com.insureai.service.impl.PolicySearchServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("unchecked")
class PolicySearchServiceTest {

    @Mock
    private CustomerPolicyRepository policyRepository;

    @Mock
    private PremiumInstallmentRepository installmentRepository;

    @Mock
    private CurrentUser currentUser;

    private PolicySearchService searchService;

    @BeforeEach
    void setUp() {
        searchService = new PolicySearchServiceImpl(policyRepository, installmentRepository, currentUser);
    }

    @Test
    @DisplayName("Empty search criteria throws IllegalArgumentException")
    void search_EmptyCriteria_ThrowsIllegalArgumentException() {
        assertThatThrownBy(() -> searchService.search(null, null, null, 0, 10))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("At least one search criterion");

        assertThatThrownBy(() -> searchService.search("  ", "", null, 0, 10))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    @DisplayName("DOB alone without policy number throws IllegalArgumentException")
    void search_DobAlone_ThrowsIllegalArgumentException() {
        assertThatThrownBy(() -> searchService.search(null, null, LocalDate.of(1990, 4, 15), 0, 10))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Date of birth cannot be searched alone");
    }

    @Test
    @DisplayName("Customer role applies customerIdFilter to query specification")
    void search_CustomerRole_AppliesCustomerIdFilter() {
        when(currentUser.isAgent()).thenReturn(false);
        when(currentUser.getId()).thenReturn(1001L);

        Page<CustomerPolicy> emptyPage = new PageImpl<>(List.of(), PageRequest.of(0, 10), 0);
        when(policyRepository.findAll(any(Specification.class), any(Pageable.class))).thenReturn(emptyPage);

        PolicySearchResponse response = searchService.search("HDP-2026-0001", null, null, 0, 10);

        assertThat(response).isNotNull();
        assertThat(response.totalElements()).isEqualTo(0);
        verify(currentUser).isAgent();
        verify(currentUser).getId();
    }

    @Test
    @DisplayName("Agent role does not filter by customerId")
    void search_AgentRole_DoesNotFilterByCustomerId() {
        when(currentUser.isAgent()).thenReturn(true);

        Page<CustomerPolicy> emptyPage = new PageImpl<>(List.of(), PageRequest.of(0, 10), 0);
        when(policyRepository.findAll(any(Specification.class), any(Pageable.class))).thenReturn(emptyPage);

        PolicySearchResponse response = searchService.search("HDP-2026-0001", null, null, 0, 10);

        assertThat(response).isNotNull();
        verify(currentUser).isAgent();
        verify(currentUser, never()).getId();
    }

    @Test
    @DisplayName("Page size is clamped between 1 and 50, page index cannot be negative")
    void search_PageParamsClamped() {
        when(currentUser.isAgent()).thenReturn(true);

        ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
        Page<CustomerPolicy> emptyPage = new PageImpl<>(List.of(), PageRequest.of(0, 50), 0);
        when(policyRepository.findAll(any(Specification.class), pageableCaptor.capture())).thenReturn(emptyPage);

        searchService.search("HDP-2026-0001", null, null, -5, 100);

        Pageable captured = pageableCaptor.getValue();
        assertThat(captured.getPageNumber()).isEqualTo(0);
        assertThat(captured.getPageSize()).isEqualTo(50);
    }

    @Test
    @DisplayName("Regression test: Empty page beyond totalPages preserves actual totalElements and totalPages")
    void search_PageBeyondTotalPages_PreservesTotalElementsAndPages() {
        when(currentUser.isAgent()).thenReturn(true);

        Page<CustomerPolicy> emptyPageBeyondRange = new PageImpl<>(List.of(), PageRequest.of(5, 2), 10);
        when(policyRepository.findAll(any(Specification.class), any(Pageable.class))).thenReturn(emptyPageBeyondRange);

        PolicySearchResponse response = searchService.search("HDP-2026-0001", null, null, 5, 2);

        assertThat(response.content()).isEmpty();
        assertThat(response.totalElements()).isEqualTo(10);
        assertThat(response.totalPages()).isEqualTo(5);
        assertThat(response.message()).contains("No policies found on page 6");
    }

    @Test
    @DisplayName("Successful search maps all policy result fields and installment financial aggregates")
    void search_Success_MapsAllFieldsAndAggregates() {
        when(currentUser.isAgent()).thenReturn(true);

        Customer customer = new Customer();
        customer.setCustomerId(1001L);
        customer.setFullName("Aarav Sharma");
        customer.setDateOfBirth(LocalDate.of(1990, 4, 15));

        InsuranceProduct product = new InsuranceProduct();
        product.setPolicyName("Silver Health Shield");
        product.setPolicyType(PolicyType.HEALTH);

        CustomerPolicy policy = new CustomerPolicy();
        policy.setPolicyId(3001L);
        policy.setPolicyNumber("HDP-2026-0001");
        policy.setCustomer(customer);
        policy.setProduct(product);
        policy.setStartDate(LocalDate.of(2026, 1, 1));
        policy.setMaturityDate(LocalDate.of(2036, 1, 1));
        policy.setTotalPremiumPayable(new BigDecimal("120000.00"));
        policy.setStatus(PolicyStatus.ACTIVE);

        Page<CustomerPolicy> page = new PageImpl<>(List.of(policy), PageRequest.of(0, 10), 1);
        when(policyRepository.findAll(any(Specification.class), any(Pageable.class))).thenReturn(page);

        PremiumInstallment inst = new PremiumInstallment();
        inst.setInstallmentId(4001L);
        inst.setPolicy(policy);
        inst.setScheduledAmount(new BigDecimal("10000.00"));
        inst.setPaidAmount(new BigDecimal("10000.00"));
        inst.setPenaltyAmount(BigDecimal.ZERO);

        when(installmentRepository.findByPolicyIds(List.of(3001L))).thenReturn(List.of(inst));

        PolicySearchResponse response = searchService.search("HDP-2026-0001", null, null, 0, 10);

        assertThat(response.content()).hasSize(1);
        PolicySearchResponse.PolicySearchResultItem item = response.content().get(0);
        assertThat(item.policyNumber()).isEqualTo("HDP-2026-0001");
        assertThat(item.customerName()).isEqualTo("Aarav Sharma");
        assertThat(item.dateOfBirth()).isEqualTo(LocalDate.of(1990, 4, 15));
        assertThat(item.policyName()).isEqualTo("Silver Health Shield");
        assertThat(item.policyType()).isEqualTo(PolicyType.HEALTH);
        assertThat(item.totalPremiumPayable()).isEqualByComparingTo("120000.00");
        assertThat(item.totalPremiumPaid()).isEqualByComparingTo("10000.00");
        assertThat(item.status()).isEqualTo(PolicyStatus.ACTIVE);
        assertThat(response.statusSummary()).containsEntry("ACTIVE", 1L);
    }
}
