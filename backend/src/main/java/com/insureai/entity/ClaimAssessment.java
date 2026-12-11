package com.insureai.entity;

import jakarta.persistence.*;
import java.time.OffsetDateTime;

@Entity
@Table(name = "claim_assessment")
public class ClaimAssessment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "assessment_id")
    private Long assessmentId;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "claim_id", nullable = false)
    private InsuranceClaim claim;

    @Column(name = "premium_compliance", nullable = false, length = 30)
    private String premiumCompliance;

    @Column(name = "policy_validity", nullable = false, length = 30)
    private String policyValidity;

    @Column(name = "document_verified", nullable = false)
    private Boolean documentVerified;

    @Column(name = "ai_summary", columnDefinition = "TEXT")
    private String aiSummary;

    @Column(name = "model_name", length = 100)
    private String modelName;

    @Column(name = "model_version", length = 100)
    private String modelVersion;

    @Column(name = "ai_source", nullable = false, length = 20)
    private String aiSource;

    @Column(name = "assessed_at", nullable = false)
    private OffsetDateTime assessedAt;

    public ClaimAssessment() {}

    public Long getAssessmentId() { return assessmentId; }
    public void setAssessmentId(Long assessmentId) { this.assessmentId = assessmentId; }

    public InsuranceClaim getClaim() { return claim; }
    public void setClaim(InsuranceClaim claim) { this.claim = claim; }

    public String getPremiumCompliance() { return premiumCompliance; }
    public void setPremiumCompliance(String premiumCompliance) { this.premiumCompliance = premiumCompliance; }

    public String getPolicyValidity() { return policyValidity; }
    public void setPolicyValidity(String policyValidity) { this.policyValidity = policyValidity; }

    public Boolean getDocumentVerified() { return documentVerified; }
    public void setDocumentVerified(Boolean documentVerified) { this.documentVerified = documentVerified; }

    public String getAiSummary() { return aiSummary; }
    public void setAiSummary(String aiSummary) { this.aiSummary = aiSummary; }

    public String getModelName() { return modelName; }
    public void setModelName(String modelName) { this.modelName = modelName; }

    public String getModelVersion() { return modelVersion; }
    public void setModelVersion(String modelVersion) { this.modelVersion = modelVersion; }

    public String getAiSource() { return aiSource; }
    public void setAiSource(String aiSource) { this.aiSource = aiSource; }

    public OffsetDateTime getAssessedAt() { return assessedAt; }
    public void setAssessedAt(OffsetDateTime assessedAt) { this.assessedAt = assessedAt; }
}
