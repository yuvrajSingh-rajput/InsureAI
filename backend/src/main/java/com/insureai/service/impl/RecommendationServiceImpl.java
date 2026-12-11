package com.insureai.service.impl;

import com.insureai.dto.request.RecommendationRequest;
import com.insureai.dto.response.AiRecommendationPlan;
import com.insureai.dto.response.RecommendationResponse;
import com.insureai.entity.AiRecommendationItem;
import com.insureai.entity.AiRecommendationRequest;
import com.insureai.entity.Customer;
import com.insureai.entity.CustomerPolicy;
import com.insureai.entity.InsuranceProduct;
import com.insureai.enums.GenerationSource;
import com.insureai.exception.ResourceNotFoundException;
import com.insureai.mapper.RecommendationMapper;
import com.insureai.repository.AiRecommendationItemRepository;
import com.insureai.repository.AiRecommendationRequestRepository;
import com.insureai.repository.CustomerPolicyRepository;
import com.insureai.repository.CustomerRepository;
import com.insureai.repository.InsuranceProductRepository;
import com.insureai.security.CurrentUser;
import com.insureai.service.RecommendationService;
import com.insureai.util.FallbackRanker;
import com.insureai.util.RecommendationValidator;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.messages.UserMessage;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.Period;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class RecommendationServiceImpl implements RecommendationService {

    private static final Logger log = LoggerFactory.getLogger(RecommendationServiceImpl.class);
    private static final String PROMPT_VERSION = "rec-v1";
    private static final String MODEL_DEPLOYMENT_VERSION = "deployment-v1";

    private final InsuranceProductRepository productRepository;
    private final CustomerPolicyRepository policyRepository;
    private final CustomerRepository customerRepository;
    private final AiRecommendationRequestRepository requestRepository;
    private final AiRecommendationItemRepository itemRepository;
    private final CurrentUser currentUser;
    private final Clock clock;
    private final ChatClient chatClient;
    private final String modelName;

    @Autowired
    public RecommendationServiceImpl(
            InsuranceProductRepository productRepository,
            CustomerPolicyRepository policyRepository,
            CustomerRepository customerRepository,
            AiRecommendationRequestRepository requestRepository,
            AiRecommendationItemRepository itemRepository,
            CurrentUser currentUser,
            Clock clock,
            ObjectProvider<ChatClient.Builder> chatClientBuilderProvider,
            @Value("${ai.active-model:gemini-3.1-flash-lite}") String modelName) {
        this.productRepository = productRepository;
        this.policyRepository = policyRepository;
        this.customerRepository = customerRepository;
        this.requestRepository = requestRepository;
        this.itemRepository = itemRepository;
        this.currentUser = currentUser;
        this.clock = clock;
        ChatClient.Builder builder = chatClientBuilderProvider.getIfAvailable();
        this.chatClient = (builder != null) ? builder.build() : null;
        this.modelName = modelName;
    }

    /**
     * Secondary constructor for direct test instantiation with a pre-built or mocked ChatClient.
     */
    public RecommendationServiceImpl(
            InsuranceProductRepository productRepository,
            CustomerPolicyRepository policyRepository,
            CustomerRepository customerRepository,
            AiRecommendationRequestRepository requestRepository,
            AiRecommendationItemRepository itemRepository,
            CurrentUser currentUser,
            Clock clock,
            ChatClient chatClient,
            String modelName) {
        this.productRepository = productRepository;
        this.policyRepository = policyRepository;
        this.customerRepository = customerRepository;
        this.requestRepository = requestRepository;
        this.itemRepository = itemRepository;
        this.currentUser = currentUser;
        this.clock = clock;
        this.chatClient = chatClient;
        this.modelName = modelName;
    }

    @Override
    @Transactional
    public RecommendationResponse generateRecommendations(RecommendationRequest request) {
        Long customerId = currentUser.getId();
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));

        LocalDate today = LocalDate.now(clock);
        LocalDate dob = (request.dateOfBirth() != null) ? request.dateOfBirth() : customer.getDateOfBirth();
        int age = Period.between(dob, today).getYears();

        // 1. Candidate Pre-filtering: Active catalog minus Owned minus Age-Ineligible
        List<InsuranceProduct> activeProducts = productRepository.findByActiveTrue();
        List<CustomerPolicy> ownedPolicies = policyRepository.findByCustomerIdWithProduct(customerId);
        Set<Long> ownedProductIds = ownedPolicies.stream()
                .map(p -> p.getProduct().getProductId())
                .collect(Collectors.toSet());

        List<InsuranceProduct> candidateProducts = activeProducts.stream()
                .filter(p -> !ownedProductIds.contains(p.getProductId()))
                .filter(p -> age >= p.getMinEntryAge() && age <= p.getMaxEntryAge())
                .toList();

        // 2. If no candidates exist, return early with message and NO model call
        if (candidateProducts.isEmpty()) {
            String emptyReason = "No insurance products currently match your eligibility criteria or available portfolio.";
            if (age < 18) {
                emptyReason = "Customer calculated age (" + age + " years) is below the minimum entry age (18 years) for insurance products.";
            } else if (age > 65) {
                emptyReason = "Customer calculated age (" + age + " years) exceeds maximum eligible entry age for available products.";
            } else if (activeProducts.stream().allMatch(p -> ownedProductIds.contains(p.getProductId()))) {
                emptyReason = "You already own all available policies in our catalog.";
            }

            return new RecommendationResponse(
                    null,
                    GenerationSource.FALLBACK,
                    age,
                    OffsetDateTime.now(),
                    List.of(),
                    emptyReason,
                    modelName
            );
        }

        Map<String, InsuranceProduct> candidateMap = candidateProducts.stream()
                .collect(Collectors.toMap(InsuranceProduct::getProductCode, p -> p));

        // 3. Formulate versioned prompt template (rec-v1) containing ONLY the candidate products
        String promptText = buildPromptText(candidateProducts, request.goals(), request.preferredTermMonths(), request.policyType());

        // 4. Spring AI ChatClient execution with structured output
        GenerationSource source = GenerationSource.AI;
        AiRecommendationPlan aiPlan = null;

        if (chatClient != null) {
            try {
                aiPlan = chatClient.prompt()
                        .messages(new UserMessage(promptText))
                        .call()
                        .entity(AiRecommendationPlan.class);
            } catch (Exception e) {
                log.warn("Spring AI ChatClient call failed: {}. Engaging deterministic FallbackRanker.", e.getMessage());
                source = GenerationSource.FALLBACK;
            }
        } else {
            log.info("No ChatClient configured. Using deterministic FallbackRanker.");
            source = GenerationSource.FALLBACK;
        }

        // 5. Post-validation: drop hallucinated product codes, dedupe, normalise suitability, cap at 5
        List<RecommendationValidator.ValidatedRecommendation> validated = (source == GenerationSource.AI && aiPlan != null && aiPlan.recommendations() != null)
                ? RecommendationValidator.validate(aiPlan.recommendations(), candidateMap, request.goals(), request.preferredTermMonths())
                : List.of();

        if (validated.isEmpty()) {
            source = GenerationSource.FALLBACK;
        }

        // 6. Persist ai_recommendation_request
        AiRecommendationRequest recRequest = new AiRecommendationRequest();
        recRequest.setCustomer(customer);
        recRequest.setInsuranceGoals(request.goals());
        recRequest.setPreferredTermMonths(request.preferredTermMonths());
        recRequest.setPreferredPolicyType(request.policyType());
        recRequest.setCalculatedAge(age);
        recRequest.setModelName(modelName);
        recRequest.setModelVersion(MODEL_DEPLOYMENT_VERSION);
        recRequest.setPromptVersion(PROMPT_VERSION);
        recRequest.setPromptText(promptText);
        recRequest.setGenerationSource(source);
        recRequest.setRequestedAt(OffsetDateTime.now());

        AiRecommendationRequest savedRequest = requestRepository.save(recRequest);

        // 7. Persist ai_recommendation_items
        List<AiRecommendationItem> finalItems = new ArrayList<>();
        if (source == GenerationSource.AI) {
            for (RecommendationValidator.ValidatedRecommendation vr : validated) {
                AiRecommendationItem item = new AiRecommendationItem();
                item.setRequest(savedRequest);
                item.setProduct(vr.product());
                item.setRankOrder(vr.rank());
                item.setRecommendationReason(vr.reason());
                item.setSuitability(vr.suitability());
                item.setSelectedForRegistration(false);
                finalItems.add(item);
            }
        } else {
            List<FallbackRanker.ScoredProduct> ranked = FallbackRanker.rank(
                    candidateProducts,
                    request.policyType(),
                    request.preferredTermMonths(),
                    request.goals()
            );

            int rank = 1;
            for (FallbackRanker.ScoredProduct sp : ranked) {
                AiRecommendationItem item = new AiRecommendationItem();
                item.setRequest(savedRequest);
                item.setProduct(sp.product());
                item.setRankOrder(rank++);
                item.setRecommendationReason(sp.reason());
                item.setSuitability(sp.suitability());
                item.setSelectedForRegistration(false);
                finalItems.add(item);
            }
        }

        itemRepository.saveAll(finalItems);

        // 8. Re-hydrate response strictly from database product master
        List<RecommendationResponse.RecommendationItemDto> dtoList = finalItems.stream()
                .map(RecommendationMapper::toItemDto)
                .toList();

        String userMessage = (source == GenerationSource.AI)
                ? "Recommendations successfully generated using InsureAI"
                : "Rule-based suggestions generated (AI model offline or fallback activated)";

        return new RecommendationResponse(
                savedRequest.getRecommendationRequestId(),
                source,
                age,
                savedRequest.getRequestedAt(),
                dtoList,
                userMessage,
                modelName
        );
    }

    @Override
    @Transactional(readOnly = true)
    public RecommendationResponse getLatestRecommendations() {
        Long customerId = currentUser.getId();
        Optional<AiRecommendationRequest> latestReqOpt = requestRepository.findFirstByCustomer_CustomerIdOrderByRequestedAtDesc(customerId);

        if (latestReqOpt.isEmpty()) {
            return new RecommendationResponse(
                    null,
                    GenerationSource.FALLBACK,
                    0,
                    OffsetDateTime.now(),
                    List.of(),
                    "No prior recommendations found",
                    modelName
            );
        }

        AiRecommendationRequest req = latestReqOpt.get();
        List<AiRecommendationItem> items = itemRepository.findByRequestIdWithProduct(req.getRecommendationRequestId());

        List<RecommendationResponse.RecommendationItemDto> dtoList = items.stream()
                .map(RecommendationMapper::toItemDto)
                .toList();

        return new RecommendationResponse(
                req.getRecommendationRequestId(),
                req.getGenerationSource(),
                req.getCalculatedAge(),
                req.getRequestedAt(),
                dtoList,
                "Retrieved latest recommendations",
                req.getModelName()
        );
    }

    private String buildPromptText(List<InsuranceProduct> candidates, String goals, Integer term, String type) {
        StringBuilder sb = new StringBuilder();
        sb.append("You are an expert insurance actuarial advisor for InsureAI. Evaluate the eligible candidate products against the user's stated goals and preferences.\n\n");
        sb.append("User Preferences:\n");
        if (goals != null && !goals.isBlank()) sb.append("- Stated Protection Goals: ").append(goals).append("\n");
        if (term != null && term > 0) sb.append("- Preferred Term Horizon: ").append(term).append(" months\n");
        if (type != null && !type.isBlank()) sb.append("- Preferred Policy Category: ").append(type).append("\n");

        sb.append("\nEligible Candidate Products (Choose ONLY from this verified catalog list):\n");
        List<InsuranceProduct> sortedCandidates = new ArrayList<>(candidates);
        sortedCandidates.sort((a, b) -> {
            int scoreA = FallbackRanker.calculateScore(a, type, term, goals);
            int scoreB = FallbackRanker.calculateScore(b, type, term, goals);
            return Integer.compare(scoreB, scoreA);
        });
        for (InsuranceProduct p : sortedCandidates) {
            sb.append(String.format("- Code: %s | Name: %s | Type: %s | Term: %d months | Sum Insured: ₹%s | Premium: ₹%s\n",
                    p.getProductCode(), p.getPolicyName(), p.getPolicyType(), p.getTermMonths(), p.getSumInsured(), p.getPremiumAmount()));
        }

        sb.append("\nActuarial Evaluation Guidelines:\n");
        sb.append("1. Goal & Term Alignment:\n");
        sb.append("   - When user goals focus on long-term income replacement, family security, capital growth, or savings with a multi-year term (e.g. 100+ months): prioritize SAVINGS and TERM products with 'HIGH' suitability over short-term annual policies.\n");
        sb.append("   - When user goals focus on health, medical expenses, hospitalization, or illness: prioritize HEALTH products with 'HIGH' suitability.\n");
        sb.append("   - When candidates have different term durations, rank the product whose term duration is closest to the user's preferred term horizon first.\n");
        sb.append("2. Under IRDAI regulations, Health policies (HEALTH) are annual 12-month renewable contracts for medical care.\n");
        sb.append("3. MANDATORY REASON REQUIREMENT: For EVERY recommended item, you MUST write a full, informative explanation in the 'reason' field (15-30 words) explaining specifically why this plan benefits the customer. NEVER write 'High', 'Medium', 'Low', or the policy name as the reason.\n");
        sb.append("4. Set 'suitability' to 'HIGH', 'MEDIUM', or 'LOW'.\n");
        sb.append("5. Rank the products from best match (rank 1) to secondary matches.\n\n");
        sb.append("Output Format Requirements:\n");
        sb.append("Output structured recommendations where each item specifies:\n");
        sb.append("- productCode: string matching the candidate code exactly\n");
        sb.append("- reason: string with personalized actuarial rationale explaining how this policy addresses their specific goals\n");
        sb.append("- suitability: HIGH, MEDIUM, or LOW\n");
        return sb.toString();
    }
}
