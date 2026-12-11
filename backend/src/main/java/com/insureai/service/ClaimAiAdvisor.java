package com.insureai.service;

import com.insureai.dto.response.ClaimEligibilityResult;
import com.insureai.entity.CustomerPolicy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;

@Component
public class ClaimAiAdvisor {

    private static final Logger log = LoggerFactory.getLogger(ClaimAiAdvisor.class);

    private final ChatClient chatClient;
    private final String modelName;

    public record AiAssessmentResult(
            String summary,
            String source,
            String modelName,
            String modelVersion
    ) {}

    public ClaimAiAdvisor(
            ObjectProvider<ChatClient.Builder> chatClientBuilderProvider,
            @Value("${ai.active-model:gemini-3.1-flash-lite}") String modelName
    ) {
        ChatClient.Builder builder = chatClientBuilderProvider.getIfAvailable();
        this.chatClient = (builder != null) ? builder.build() : null;
        this.modelName = modelName;
    }

    public AiAssessmentResult assess(
            CustomerPolicy policy,
            LocalDate claimDate,
            BigDecimal claimAmount,
            String claimDescription,
            boolean documentsAvailable,
            ClaimEligibilityResult eligibilityResult
    ) {
        String fallbackSummary = generateFallbackSummary(policy, claimDate, claimAmount, documentsAvailable, eligibilityResult);

        if (chatClient == null) {
            return new AiAssessmentResult(fallbackSummary, "FALLBACK", modelName, "1.0-deterministic");
        }

        try {
            String prompt = """
                    You are an actuarial assistant for InsureAI – Intelligent AI powered Insurance Management System.
                    Provide a concise 2-sentence actuarial assessment note for this claim.
                    
                    Policy: %s (%s)
                    Sum Insured: %s
                    Claim Date: %s
                    Claim Amount: %s
                    Supporting Documents: %s
                    Deterministic Engine Status: %s
                    Engine Checks: %s
                    Customer Claim Description: %s
                    
                    Important: You do NOT approve or reject claims. State the findings objectively.
                    """.formatted(
                    policy.getPolicyNumber(),
                    policy.getProduct().getPolicyName(),
                    policy.getSumInsured(),
                    claimDate,
                    claimAmount,
                    documentsAvailable ? "AVAILABLE" : "NOT_AVAILABLE",
                    eligibilityResult.derivedStatus(),
                    String.join("; ", eligibilityResult.reasons()),
                    claimDescription
            );

            String response = chatClient.prompt()
                    .user(prompt)
                    .call()
                    .content();

            if (response != null && !response.isBlank()) {
                return new AiAssessmentResult(response.trim(), "AI", modelName, "gemini-flash");
            }
        } catch (Exception e) {
            log.warn("Spring AI claim assessment failed or timed out. Falling back to deterministic summary: {}", e.getMessage());
        }

        return new AiAssessmentResult(fallbackSummary, "FALLBACK", modelName, "1.0-deterministic");
    }

    private String generateFallbackSummary(
            CustomerPolicy policy,
            LocalDate claimDate,
            BigDecimal claimAmount,
            boolean documentsAvailable,
            ClaimEligibilityResult eligibilityResult
    ) {
        return "Deterministic actuarial check: Policy " + policy.getPolicyNumber() + " evaluated on " + claimDate +
                " for amount " + claimAmount + ". Deterministic status: " + eligibilityResult.derivedStatus() +
                ". Documents: " + (documentsAvailable ? "Verified" : "Missing") +
                ". Key findings: " + String.join("; ", eligibilityResult.reasons());
    }
}
