package com.insureai.entity;

import com.insureai.enums.GenerationSource;
import jakarta.persistence.*;
import java.time.OffsetDateTime;

@Entity
@Table(name = "ai_recommendation_request")
public class AiRecommendationRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "recommendation_request_id")
    private Long recommendationRequestId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id", nullable = false)
    private Customer customer;

    @Column(name = "insurance_goals", length = 1000)
    private String insuranceGoals;

    @Column(name = "preferred_term_months")
    private Integer preferredTermMonths;

    @Column(name = "preferred_policy_type", length = 20)
    private String preferredPolicyType;

    @Column(name = "calculated_age", nullable = false)
    private Integer calculatedAge;

    @Column(name = "model_name", nullable = false, length = 100)
    private String modelName;

    @Column(name = "model_version", nullable = false, length = 100)
    private String modelVersion;

    @Column(name = "prompt_version", nullable = false, length = 50)
    private String promptVersion;

    @Column(name = "prompt_text", columnDefinition = "TEXT")
    private String promptText;

    @Enumerated(EnumType.STRING)
    @Column(name = "generation_source", nullable = false, length = 20)
    private GenerationSource generationSource = GenerationSource.AI;

    @Column(name = "requested_at", nullable = false)
    private OffsetDateTime requestedAt = OffsetDateTime.now();

    public AiRecommendationRequest() {}

    public Long getRecommendationRequestId() { return recommendationRequestId; }
    public void setRecommendationRequestId(Long recommendationRequestId) { this.recommendationRequestId = recommendationRequestId; }

    public Customer getCustomer() { return customer; }
    public void setCustomer(Customer customer) { this.customer = customer; }

    public String getInsuranceGoals() { return insuranceGoals; }
    public void setInsuranceGoals(String insuranceGoals) { this.insuranceGoals = insuranceGoals; }

    public Integer getPreferredTermMonths() { return preferredTermMonths; }
    public void setPreferredTermMonths(Integer preferredTermMonths) { this.preferredTermMonths = preferredTermMonths; }

    public String getPreferredPolicyType() { return preferredPolicyType; }
    public void setPreferredPolicyType(String preferredPolicyType) { this.preferredPolicyType = preferredPolicyType; }

    public Integer getCalculatedAge() { return calculatedAge; }
    public void setCalculatedAge(Integer calculatedAge) { this.calculatedAge = calculatedAge; }

    public String getModelName() { return modelName; }
    public void setModelName(String modelName) { this.modelName = modelName; }

    public String getModelVersion() { return modelVersion; }
    public void setModelVersion(String modelVersion) { this.modelVersion = modelVersion; }

    public String getPromptVersion() { return promptVersion; }
    public void setPromptVersion(String promptVersion) { this.promptVersion = promptVersion; }

    public String getPromptText() { return promptText; }
    public void setPromptText(String promptText) { this.promptText = promptText; }

    public GenerationSource getGenerationSource() { return generationSource; }
    public void setGenerationSource(GenerationSource generationSource) { this.generationSource = generationSource; }

    public OffsetDateTime getRequestedAt() { return requestedAt; }
    public void setRequestedAt(OffsetDateTime requestedAt) { this.requestedAt = requestedAt; }
}
