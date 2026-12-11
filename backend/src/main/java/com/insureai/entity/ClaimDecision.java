package com.insureai.entity;

import com.insureai.enums.ClaimStatus;
import jakarta.persistence.*;
import java.time.OffsetDateTime;

@Entity
@Table(name = "claim_decision")
public class ClaimDecision {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "decision_id")
    private Long decisionId;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "claim_id", nullable = false)
    private InsuranceClaim claim;

    @Enumerated(EnumType.STRING)
    @Column(name = "final_status", nullable = false, length = 30)
    private ClaimStatus finalStatus;

    @Column(name = "decision_reasons", nullable = false, columnDefinition = "TEXT")
    private String decisionReasons;

    @Column(name = "processing_user_id", nullable = false, length = 50)
    private String processingUserId;

    @Column(name = "decision_timestamp", nullable = false)
    private OffsetDateTime decisionTimestamp;

    public ClaimDecision() {}

    public Long getDecisionId() { return decisionId; }
    public void setDecisionId(Long decisionId) { this.decisionId = decisionId; }

    public InsuranceClaim getClaim() { return claim; }
    public void setClaim(InsuranceClaim claim) { this.claim = claim; }

    public ClaimStatus getFinalStatus() { return finalStatus; }
    public void setFinalStatus(ClaimStatus finalStatus) { this.finalStatus = finalStatus; }

    public String getDecisionReasons() { return decisionReasons; }
    public void setDecisionReasons(String decisionReasons) { this.decisionReasons = decisionReasons; }

    public String getProcessingUserId() { return processingUserId; }
    public void setProcessingUserId(String processingUserId) { this.processingUserId = processingUserId; }

    public OffsetDateTime getDecisionTimestamp() { return decisionTimestamp; }
    public void setDecisionTimestamp(OffsetDateTime decisionTimestamp) { this.decisionTimestamp = decisionTimestamp; }
}
