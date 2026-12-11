package com.insureai.entity;

import com.insureai.enums.Suitability;
import jakarta.persistence.*;

@Entity
@Table(name = "ai_recommendation_item")
public class AiRecommendationItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "recommendation_item_id")
    private Long recommendationItemId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "recommendation_request_id", nullable = false)
    private AiRecommendationRequest request;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id", nullable = false)
    private InsuranceProduct product;

    @Column(name = "rank_order", nullable = false)
    private Integer rankOrder;

    @Column(name = "recommendation_reason", nullable = false, length = 500)
    private String recommendationReason;

    @Enumerated(EnumType.STRING)
    @Column(name = "suitability", nullable = false, length = 20)
    private Suitability suitability;

    @Column(name = "selected_for_registration", nullable = false)
    private Boolean selectedForRegistration = false;

    public AiRecommendationItem() {}

    public Long getRecommendationItemId() { return recommendationItemId; }
    public void setRecommendationItemId(Long recommendationItemId) { this.recommendationItemId = recommendationItemId; }

    public AiRecommendationRequest getRequest() { return request; }
    public void setRequest(AiRecommendationRequest request) { this.request = request; }

    public InsuranceProduct getProduct() { return product; }
    public void setProduct(InsuranceProduct product) { this.product = product; }

    public Integer getRankOrder() { return rankOrder; }
    public void setRankOrder(Integer rankOrder) { this.rankOrder = rankOrder; }

    public String getRecommendationReason() { return recommendationReason; }
    public void setRecommendationReason(String recommendationReason) { this.recommendationReason = recommendationReason; }

    public Suitability getSuitability() { return suitability; }
    public void setSuitability(Suitability suitability) { this.suitability = suitability; }

    public Boolean getSelectedForRegistration() { return selectedForRegistration; }
    public void setSelectedForRegistration(Boolean selectedForRegistration) { this.selectedForRegistration = selectedForRegistration; }
}
