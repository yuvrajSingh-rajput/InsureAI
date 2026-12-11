package com.insureai.service;

import com.insureai.dto.response.AvailableProductResponse;
import com.insureai.entity.CustomerPolicy;
import com.insureai.entity.InsuranceProduct;
import com.insureai.enums.PolicyType;
import com.insureai.enums.PremiumFrequency;
import com.insureai.repository.CustomerPolicyRepository;
import com.insureai.repository.InsuranceProductRepository;
import com.insureai.security.CurrentUser;
import com.insureai.service.impl.ProductServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {

    @Mock
    private InsuranceProductRepository productRepository;

    @Mock
    private CustomerPolicyRepository policyRepository;

    private Long mockCurrentUserId = 1001L;
    private CurrentUser currentUser;
    private ProductService productService;

    private InsuranceProduct termProduct;
    private InsuranceProduct healthProduct;
    private InsuranceProduct savingsProduct;

    @BeforeEach
    void setUp() {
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

        productService = new ProductServiceImpl(productRepository, policyRepository, currentUser);

        termProduct = createProduct(201L, "HD-TERM-001", "HealthDekho Term Shield", PolicyType.TERM);
        healthProduct = createProduct(202L, "HD-HEALTH-001", "HealthDekho Health Suraksha", PolicyType.HEALTH);
        savingsProduct = createProduct(203L, "HD-SAV-001", "HealthDekho Smart Savings", PolicyType.SAVINGS);

        when(productRepository.findByActiveTrue()).thenReturn(List.of(termProduct, healthProduct, savingsProduct));
    }

    private InsuranceProduct createProduct(Long id, String code, String name, PolicyType type) {
        InsuranceProduct product = new InsuranceProduct();
        product.setProductId(id);
        product.setProductCode(code);
        product.setPolicyName(name);
        product.setPolicyType(type);
        product.setTermMonths(120);
        product.setPremiumFrequency(PremiumFrequency.YEARLY);
        product.setPremiumAmount(new BigDecimal("10000.00"));
        product.setSumInsured(new BigDecimal("1000000.00"));
        product.setMinEntryAge(18);
        product.setMaxEntryAge(65);
        product.setActive(true);
        return product;
    }

    @Test
    @DisplayName("FR-1: Aarav (1001) holds HD-TERM-001 and sees available {HD-HEALTH-001, HD-SAV-001}")
    void getAvailableProductsForAarav() {
        mockCurrentUserId = 1001L;

        CustomerPolicy ownedPolicy = new CustomerPolicy();
        ownedPolicy.setProduct(termProduct);
        when(policyRepository.findByCustomerIdWithProduct(1001L)).thenReturn(List.of(ownedPolicy));

        List<AvailableProductResponse> available = productService.getAvailableProducts();

        assertThat(available).hasSize(2);
        assertThat(available.stream().map(AvailableProductResponse::productCode))
                .containsExactlyInAnyOrder("HD-HEALTH-001", "HD-SAV-001");
    }

    @Test
    @DisplayName("FR-1: Rohan (1002) holds 0 policies and sees all 3 available products")
    void getAvailableProductsForRohan() {
        mockCurrentUserId = 1002L;

        when(policyRepository.findByCustomerIdWithProduct(1002L)).thenReturn(List.of());

        List<AvailableProductResponse> available = productService.getAvailableProducts();

        assertThat(available).hasSize(3);
        assertThat(available.stream().map(AvailableProductResponse::productCode))
                .containsExactlyInAnyOrder("HD-TERM-001", "HD-HEALTH-001", "HD-SAV-001");
    }

    @Test
    @DisplayName("FR-1: Meera (1003) holds HD-HEALTH-001 and sees available {HD-TERM-001, HD-SAV-001}")
    void getAvailableProductsForMeera() {
        mockCurrentUserId = 1003L;

        CustomerPolicy ownedPolicy = new CustomerPolicy();
        ownedPolicy.setProduct(healthProduct);
        when(policyRepository.findByCustomerIdWithProduct(1003L)).thenReturn(List.of(ownedPolicy));

        List<AvailableProductResponse> available = productService.getAvailableProducts();

        assertThat(available).hasSize(2);
        assertThat(available.stream().map(AvailableProductResponse::productCode))
                .containsExactlyInAnyOrder("HD-TERM-001", "HD-SAV-001");
    }
}
