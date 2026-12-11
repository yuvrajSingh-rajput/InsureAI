package com.insureai.util;

import com.insureai.entity.InsuranceProduct;
import com.insureai.enums.PolicyType;
import com.insureai.enums.PremiumFrequency;
import com.insureai.enums.Suitability;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class FallbackRankerTest {

    @Test
    @DisplayName("Ranks matching policy type first with HIGH suitability")
    void shouldRankMatchingTypeFirst() {
        InsuranceProduct term = new InsuranceProduct();
        term.setProductCode("HD-TERM-001");
        term.setPolicyName("HealthDekho Secure Term");
        term.setPolicyType(PolicyType.TERM);
        term.setTermMonths(240);
        term.setPremiumFrequency(PremiumFrequency.MONTHLY);
        term.setPremiumAmount(new BigDecimal("1250.00"));
        term.setSumInsured(new BigDecimal("5000000.00"));
        term.setMinEntryAge(18);
        term.setMaxEntryAge(60);

        InsuranceProduct health = new InsuranceProduct();
        health.setProductCode("HD-HEALTH-001");
        health.setPolicyName("HealthDekho Family Health");
        health.setPolicyType(PolicyType.HEALTH);
        health.setTermMonths(12);
        health.setPremiumFrequency(PremiumFrequency.YEARLY);
        health.setPremiumAmount(new BigDecimal("18000.00"));
        health.setSumInsured(new BigDecimal("1000000.00"));
        health.setMinEntryAge(18);
        health.setMaxEntryAge(65);

        List<FallbackRanker.ScoredProduct> ranked = FallbackRanker.rank(List.of(term, health), "HEALTH", 12);

        assertThat(ranked).hasSize(2);
        assertThat(ranked.getFirst().product().getProductCode()).isEqualTo("HD-HEALTH-001");
        assertThat(ranked.getFirst().suitability()).isEqualTo(Suitability.HIGH);
    }
}
