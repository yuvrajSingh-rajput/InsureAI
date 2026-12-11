package com.insureai.util;

import com.insureai.dto.response.AiRecommendationPlan.AiPlanItem;
import com.insureai.entity.InsuranceProduct;
import com.insureai.enums.PolicyType;
import com.insureai.enums.Suitability;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class RecommendationValidatorTest {

    private Map<String, InsuranceProduct> candidates;
    private InsuranceProduct p1;
    private InsuranceProduct p2;
    private InsuranceProduct p3;

    @BeforeEach
    void setUp() {
        p1 = createProduct(201L, "HD-TERM-001", "HealthDekho Term Shield");
        p2 = createProduct(202L, "HD-HEALTH-001", "HealthDekho Health Suraksha");
        p3 = createProduct(203L, "HD-SAV-001", "HealthDekho Smart Savings");

        candidates = Map.of(
                p1.getProductCode(), p1,
                p2.getProductCode(), p2,
                p3.getProductCode(), p3
        );
    }

    private InsuranceProduct createProduct(Long id, String code, String name) {
        InsuranceProduct p = new InsuranceProduct();
        p.setProductId(id);
        p.setProductCode(code);
        p.setPolicyName(name);
        p.setPolicyType(PolicyType.TERM);
        p.setTermMonths(120);
        p.setSumInsured(new BigDecimal("1000000.00"));
        p.setPremiumAmount(new BigDecimal("5000.00"));
        p.setActive(true);
        return p;
    }

    @Test
    @DisplayName("Drops hallucinated product codes not present in the candidate set")
    void dropsHallucinatedCodes() {
        List<AiPlanItem> raw = List.of(
                new AiPlanItem("HALLUCINATED-CODE-999", "Great plan", "HIGH"),
                new AiPlanItem("HD-TERM-001", "Eligible term protection", "HIGH")
        );

        var result = RecommendationValidator.validate(raw, candidates);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).product().getProductCode()).isEqualTo("HD-TERM-001");
        assertThat(result.get(0).rank()).isEqualTo(1);
    }

    @Test
    @DisplayName("Deduplicates repeated product codes while preserving first occurrence order")
    void deduplicatesCodes() {
        List<AiPlanItem> raw = List.of(
                new AiPlanItem("HD-TERM-001", "First pick", "HIGH"),
                new AiPlanItem("HD-TERM-001", "Duplicate pick", "LOW"),
                new AiPlanItem("HD-HEALTH-001", "Second pick", "MEDIUM")
        );

        var result = RecommendationValidator.validate(raw, candidates);

        assertThat(result).hasSize(2);
        assertThat(result.get(0).product().getProductCode()).isEqualTo("HD-TERM-001");
        assertThat(result.get(0).rank()).isEqualTo(1);
        assertThat(result.get(1).product().getProductCode()).isEqualTo("HD-HEALTH-001");
        assertThat(result.get(1).rank()).isEqualTo(2);
    }

    @Test
    @DisplayName("Normalises suitability to HIGH, MEDIUM, LOW with case-insensitivity and default fallback")
    void normalisesSuitability() {
        List<AiPlanItem> raw = List.of(
                new AiPlanItem("HD-TERM-001", "Reason 1", "high"),
                new AiPlanItem("HD-HEALTH-001", "Reason 2", "INVALID_SUITABILITY"),
                new AiPlanItem("HD-SAV-001", "Reason 3", null)
        );

        var result = RecommendationValidator.validate(raw, candidates);

        assertThat(result.get(0).suitability()).isEqualTo(Suitability.HIGH);
        assertThat(result.get(1).suitability()).isEqualTo(Suitability.MEDIUM);
        assertThat(result.get(2).suitability()).isEqualTo(Suitability.MEDIUM);
    }

    @Test
    @DisplayName("Caps recommendations at MAX_RECOMMENDATIONS (5)")
    void capsListAtMax() {
        InsuranceProduct p4 = createProduct(204L, "HD-4", "Plan 4");
        InsuranceProduct p5 = createProduct(205L, "HD-5", "Plan 5");
        InsuranceProduct p6 = createProduct(206L, "HD-6", "Plan 6");

        Map<String, InsuranceProduct> sixCandidates = Map.of(
                p1.getProductCode(), p1,
                p2.getProductCode(), p2,
                p3.getProductCode(), p3,
                p4.getProductCode(), p4,
                p5.getProductCode(), p5,
                p6.getProductCode(), p6
        );

        List<AiPlanItem> raw = List.of(
                new AiPlanItem("HD-TERM-001", "1", "HIGH"),
                new AiPlanItem("HD-HEALTH-001", "2", "HIGH"),
                new AiPlanItem("HD-SAV-001", "3", "HIGH"),
                new AiPlanItem("HD-4", "4", "HIGH"),
                new AiPlanItem("HD-5", "5", "HIGH"),
                new AiPlanItem("HD-6", "6", "HIGH")
        );

        var result = RecommendationValidator.validate(raw, sixCandidates);

        assertThat(result).hasSize(5);
        assertThat(result.stream().map(r -> r.product().getProductCode()))
                .containsExactly("HD-TERM-001", "HD-HEALTH-001", "HD-SAV-001", "HD-4", "HD-5");
    }

    @Test
    @DisplayName("Replaces trivial or single-word reason like 'High' with domain actuarial justification")
    void replacesTrivialReason() {
        List<AiPlanItem> raw = List.of(
                new AiPlanItem("HD-TERM-001", "High", "HIGH"),
                new AiPlanItem("HD-HEALTH-001", "High", "HIGH")
        );

        var result = RecommendationValidator.validate(raw, candidates, "Family security", 120);

        assertThat(result).hasSize(2);
        assertThat(result.get(0).reason().trim()).isNotEqualToIgnoringCase("High");
        assertThat(result.get(0).reason().trim()).isNotEqualToIgnoringCase("High.");
        assertThat(result.get(0).reason().length()).isGreaterThanOrEqualTo(25);
    }

    @Test
    @DisplayName("Re-ranks based on goal and term alignment when model produces suboptimal order")
    void reranksBasedOnGoalAndTermAlignment() {
        InsuranceProduct health = createProduct(201L, "HD-HEALTH-001", "Family Health");
        health.setPolicyType(PolicyType.HEALTH);
        health.setTermMonths(12);

        InsuranceProduct savings = createProduct(203L, "HD-SAV-001", "Smart Savings");
        savings.setPolicyType(PolicyType.SAVINGS);
        savings.setTermMonths(120);

        Map<String, InsuranceProduct> map = Map.of(
                health.getProductCode(), health,
                savings.getProductCode(), savings
        );

        List<AiPlanItem> raw = List.of(
                new AiPlanItem("HD-HEALTH-001", "High", "HIGH"),
                new AiPlanItem("HD-SAV-001", "High", "HIGH")
        );

        var result = RecommendationValidator.validate(raw, map, "Long-term income replacement and high sum insured for family security", 130);

        assertThat(result).hasSize(2);
        assertThat(result.get(0).product().getProductCode()).isEqualTo("HD-SAV-001");
        assertThat(result.get(0).rank()).isEqualTo(1);
        assertThat(result.get(0).suitability()).isEqualTo(Suitability.HIGH);

        assertThat(result.get(1).product().getProductCode()).isEqualTo("HD-HEALTH-001");
        assertThat(result.get(1).rank()).isEqualTo(2);
    }

    @Test
    @DisplayName("Returns empty list when input or candidates is null or empty")
    void handlesNullOrEmpty() {
        assertThat(RecommendationValidator.validate(null, candidates)).isEmpty();
        assertThat(RecommendationValidator.validate(List.of(), candidates)).isEmpty();
        assertThat(RecommendationValidator.validate(List.of(new AiPlanItem("HD-TERM-001", "", "HIGH")), null)).isEmpty();
        assertThat(RecommendationValidator.validate(List.of(new AiPlanItem("HD-TERM-001", "", "HIGH")), Map.of())).isEmpty();
    }
}
