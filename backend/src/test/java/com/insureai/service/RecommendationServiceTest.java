package com.insureai.service;

import com.insureai.dto.request.RecommendationRequest;
import com.insureai.dto.response.AiRecommendationPlan;
import com.insureai.dto.response.AiRecommendationPlan.AiPlanItem;
import com.insureai.dto.response.RecommendationResponse;
import com.insureai.entity.Customer;
import com.insureai.entity.CustomerPolicy;
import com.insureai.entity.InsuranceProduct;
import com.insureai.enums.CustomerStatus;
import com.insureai.enums.GenerationSource;
import com.insureai.enums.PolicyType;
import com.insureai.enums.PremiumFrequency;
import com.insureai.enums.Role;
import com.insureai.enums.Suitability;
import com.insureai.repository.AiRecommendationItemRepository;
import com.insureai.repository.AiRecommendationRequestRepository;
import com.insureai.repository.CustomerPolicyRepository;
import com.insureai.repository.CustomerRepository;
import com.insureai.repository.InsuranceProductRepository;
import com.insureai.security.CurrentUser;
import com.insureai.service.impl.RecommendationServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.messages.Message;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RecommendationServiceTest {

    @Mock
    private InsuranceProductRepository productRepository;

    @Mock
    private CustomerPolicyRepository policyRepository;

    @Mock
    private CustomerRepository customerRepository;

    @Mock
    private AiRecommendationRequestRepository requestRepository;

    @Mock
    private AiRecommendationItemRepository itemRepository;

    @Mock
    private ChatClient chatClient;

    @Mock
    private ChatClient.ChatClientRequestSpec requestSpec;

    @Mock
    private ChatClient.CallResponseSpec callResponseSpec;

    private CurrentUser currentUser;
    private Clock fixedClock;
    private RecommendationService recommendationService;

    private Customer customer;
    private InsuranceProduct termProduct;
    private InsuranceProduct healthProduct;
    private InsuranceProduct savingsProduct;

    @BeforeEach
    void setUp() {
        fixedClock = Clock.fixed(Instant.parse("2026-11-26T12:00:00Z"), ZoneId.of("UTC"));
        currentUser = new CurrentUser() {
            @Override
            public Long getId() {
                return 1001L;
            }

            @Override
            public boolean isAgent() {
                return false;
            }
        };

        recommendationService = new RecommendationServiceImpl(
                productRepository,
                policyRepository,
                customerRepository,
                requestRepository,
                itemRepository,
                currentUser,
                fixedClock,
                chatClient,
                "gemini-3.1-flash-lite"
        );

        customer = new Customer("aarav.sharma@example.com", "hash", "Aarav Sharma", LocalDate.of(1990, 4, 15), "9876501001", Role.CUSTOMER, CustomerStatus.ACTIVE);
        customer.setCustomerId(1001L);

        termProduct = createProduct(201L, "HD-TERM-001", "HealthDekho Secure Term", PolicyType.TERM, 18, 60);
        healthProduct = createProduct(202L, "HD-HEALTH-001", "HealthDekho Family Health", PolicyType.HEALTH, 18, 65);
        savingsProduct = createProduct(203L, "HD-SAV-001", "HealthDekho Smart Savings", PolicyType.SAVINGS, 21, 55);

        lenient().when(customerRepository.findById(1001L)).thenReturn(Optional.of(customer));
        lenient().when(requestRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
    }

    private InsuranceProduct createProduct(Long id, String code, String name, PolicyType type, int minAge, int maxAge) {
        InsuranceProduct p = new InsuranceProduct();
        p.setProductId(id);
        p.setProductCode(code);
        p.setPolicyName(name);
        p.setPolicyType(type);
        p.setTermMonths(120);
        p.setPremiumFrequency(PremiumFrequency.YEARLY);
        p.setPremiumAmount(new BigDecimal("10000.00"));
        p.setSumInsured(new BigDecimal("1000000.00"));
        p.setMinEntryAge(minAge);
        p.setMaxEntryAge(maxAge);
        p.setActive(true);
        return p;
    }

    @Test
    @DisplayName("Happy Path: Spring AI ChatClient generates structured recommendations with source = AI")
    void happyPath_SpringAiStructuredOutput() {
        when(productRepository.findByActiveTrue()).thenReturn(List.of(termProduct, healthProduct, savingsProduct));
        when(policyRepository.findByCustomerIdWithProduct(1001L)).thenReturn(List.of());

        when(chatClient.prompt()).thenReturn(requestSpec);
        lenient().when(requestSpec.user(anyString())).thenReturn(requestSpec);
        lenient().when(requestSpec.messages(any(Message[].class))).thenReturn(requestSpec);
        when(requestSpec.call()).thenReturn(callResponseSpec);

        AiRecommendationPlan plan = new AiRecommendationPlan(List.of(
                new AiPlanItem("HD-TERM-001", "Best comprehensive family income protection", "HIGH"),
                new AiPlanItem("HD-SAV-001", "Disciplined wealth generation", "MEDIUM")
        ));
        when(callResponseSpec.entity(AiRecommendationPlan.class)).thenReturn(plan);

        RecommendationRequest req = new RecommendationRequest(null, "Protect family income", 120, "TERM");
        RecommendationResponse response = recommendationService.generateRecommendations(req);

        assertThat(response).isNotNull();
        assertThat(response.source()).isEqualTo(GenerationSource.AI);
        assertThat(response.recommendations()).hasSize(2);

        var first = response.recommendations().get(0);
        assertThat(first.productCode()).isEqualTo("HD-TERM-001");
        assertThat(first.policyName()).isEqualTo("HealthDekho Secure Term");
        assertThat(first.rankOrder()).isEqualTo(1);
        assertThat(first.suitability()).isEqualTo(Suitability.HIGH);

        verify(itemRepository).saveAll(any());
        verify(requestRepository, atLeastOnce()).save(any());
    }

    @Test
    @DisplayName("Hallucinated product codes returned by LLM are dropped; valid candidate retained")
    void dropsHallucinatedProductCodes() {
        when(productRepository.findByActiveTrue()).thenReturn(List.of(termProduct, healthProduct));
        when(policyRepository.findByCustomerIdWithProduct(1001L)).thenReturn(List.of());

        when(chatClient.prompt()).thenReturn(requestSpec);
        lenient().when(requestSpec.user(anyString())).thenReturn(requestSpec);
        lenient().when(requestSpec.messages(any(Message[].class))).thenReturn(requestSpec);
        when(requestSpec.call()).thenReturn(callResponseSpec);

        AiRecommendationPlan plan = new AiRecommendationPlan(List.of(
                new AiPlanItem("NON-EXISTENT-XYZ-999", "Imaginary policy", "HIGH"),
                new AiPlanItem("HD-TERM-001", "Valid catalog plan", "HIGH")
        ));
        when(callResponseSpec.entity(AiRecommendationPlan.class)).thenReturn(plan);

        RecommendationRequest req = new RecommendationRequest(null, "Term coverage", 120, null);
        RecommendationResponse response = recommendationService.generateRecommendations(req);

        assertThat(response.source()).isEqualTo(GenerationSource.AI);
        assertThat(response.recommendations()).hasSize(1);
        assertThat(response.recommendations().get(0).productCode()).isEqualTo("HD-TERM-001");
    }

    @Test
    @DisplayName("Garbage or malformed JSON from ChatClient triggers deterministic FallbackRanker")
    void garbageJsonGivesFallback() {
        when(productRepository.findByActiveTrue()).thenReturn(List.of(termProduct, healthProduct));
        when(policyRepository.findByCustomerIdWithProduct(1001L)).thenReturn(List.of());

        when(chatClient.prompt()).thenReturn(requestSpec);
        lenient().when(requestSpec.user(anyString())).thenReturn(requestSpec);
        lenient().when(requestSpec.messages(any(Message[].class))).thenReturn(requestSpec);
        when(requestSpec.call()).thenReturn(callResponseSpec);
        when(callResponseSpec.entity(AiRecommendationPlan.class)).thenThrow(new RuntimeException("Malformed JSON string from model"));

        RecommendationRequest req = new RecommendationRequest(null, "Term coverage", 120, "TERM");
        RecommendationResponse response = recommendationService.generateRecommendations(req);

        assertThat(response).isNotNull();
        assertThat(response.source()).isEqualTo(GenerationSource.FALLBACK);
        assertThat(response.recommendations()).isNotEmpty();
        assertThat(response.message()).contains("fallback");
    }

    @Test
    @DisplayName("ChatClient exception (connection timeout, bad API key) triggers FallbackRanker; never throws 500")
    void exceptionGivesFallback() {
        when(productRepository.findByActiveTrue()).thenReturn(List.of(termProduct, healthProduct));
        when(policyRepository.findByCustomerIdWithProduct(1001L)).thenReturn(List.of());

        when(chatClient.prompt()).thenReturn(requestSpec);
        lenient().when(requestSpec.user(anyString())).thenReturn(requestSpec);
        lenient().when(requestSpec.messages(any(Message[].class))).thenReturn(requestSpec);
        when(requestSpec.call()).thenThrow(new RuntimeException("Connection timed out to Gemini endpoint"));

        RecommendationRequest req = new RecommendationRequest(null, "Term coverage", 120, "TERM");
        RecommendationResponse response = recommendationService.generateRecommendations(req);

        assertThat(response).isNotNull();
        assertThat(response.source()).isEqualTo(GenerationSource.FALLBACK);
        assertThat(response.recommendations()).isNotEmpty();
    }

    @Test
    @DisplayName("No eligible candidates means NO model call; returns empty result with explanatory message")
    void noCandidatesMeansNoModelCall() {
        CustomerPolicy owned = new CustomerPolicy();
        owned.setProduct(termProduct);
        when(productRepository.findByActiveTrue()).thenReturn(List.of(termProduct));
        when(policyRepository.findByCustomerIdWithProduct(1001L)).thenReturn(List.of(owned));

        RecommendationRequest req = new RecommendationRequest(null, "Want another term policy", 120, "TERM");
        RecommendationResponse response = recommendationService.generateRecommendations(req);

        assertThat(response).isNotNull();
        assertThat(response.recommendations()).isEmpty();
        assertThat(response.source()).isEqualTo(GenerationSource.FALLBACK);
        assertThat(response.message()).contains("already own all available policies");

        verifyNoInteractions(chatClient);
    }
}
