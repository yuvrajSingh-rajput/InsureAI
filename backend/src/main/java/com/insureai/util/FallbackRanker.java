package com.insureai.util;

import com.insureai.entity.InsuranceProduct;
import com.insureai.enums.PolicyType;
import com.insureai.enums.Suitability;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

public final class FallbackRanker {

    private FallbackRanker() {}

    public record ScoredProduct(
            InsuranceProduct product,
            int score,
            String reason,
            Suitability suitability
    ) {}

    public static List<ScoredProduct> rank(List<InsuranceProduct> candidates, String preferredType, Integer preferredTermMonths) {
        return rank(candidates, preferredType, preferredTermMonths, null);
    }

    public static int calculateScore(InsuranceProduct p, String preferredType, Integer preferredTermMonths, String goals) {
        int score = 0;
        String lowerGoals = (goals != null) ? goals.trim().toLowerCase() : "";

        if (preferredType != null && !preferredType.isBlank()) {
            if (p.getPolicyType().name().equalsIgnoreCase(preferredType.trim())) {
                score += 4;
            }
        }

        if (!lowerGoals.isEmpty()) {
            if (p.getPolicyType() == PolicyType.HEALTH && (lowerGoals.contains("health") || lowerGoals.contains("hospital") || lowerGoals.contains("medical") || lowerGoals.contains("illness") || lowerGoals.contains("mediclaim"))) {
                score += 3;
            } else if (p.getPolicyType() == PolicyType.SAVINGS && (lowerGoals.contains("saving") || lowerGoals.contains("wealth") || lowerGoals.contains("growth") || lowerGoals.contains("invest") || lowerGoals.contains("capital") || lowerGoals.contains("return"))) {
                score += 3;
            } else if (p.getPolicyType() == PolicyType.TERM && (lowerGoals.contains("income") || lowerGoals.contains("life") || lowerGoals.contains("death") || lowerGoals.contains("family protect") || lowerGoals.contains("security"))) {
                score += 3;
            } else if (p.getPolicyType() == PolicyType.SAVINGS && (lowerGoals.contains("income") || lowerGoals.contains("security"))) {
                score += 2;
            }
        }

        if (preferredTermMonths != null && preferredTermMonths > 0) {
            int diff = Math.abs(p.getTermMonths() - preferredTermMonths);
            if (diff == 0) {
                score += 3;
            } else if (diff <= 36) {
                score += 2;
            } else if (diff <= 60) {
                score += 1;
            } else if (diff > 80) {
                score -= 1;
            }
        }

        return score;
    }

    public static List<ScoredProduct> rank(List<InsuranceProduct> candidates, String preferredType, Integer preferredTermMonths, String goals) {
        List<ScoredProduct> scored = new ArrayList<>();
        String lowerGoals = (goals != null) ? goals.trim().toLowerCase() : "";

        for (InsuranceProduct p : candidates) {
            int score = calculateScore(p, preferredType, preferredTermMonths, goals);
            StringBuilder reasonBuilder = new StringBuilder();

            if (preferredType != null && !preferredType.isBlank()) {
                if (p.getPolicyType().name().equalsIgnoreCase(preferredType.trim())) {
                    reasonBuilder.append("Directly matches your preferred policy type (").append(p.getPolicyType().name()).append("). ");
                }
            }

            if (!lowerGoals.isEmpty()) {
                if (p.getPolicyType() == PolicyType.HEALTH && (lowerGoals.contains("health") || lowerGoals.contains("hospital") || lowerGoals.contains("medical") || lowerGoals.contains("illness") || lowerGoals.contains("mediclaim"))) {
                    reasonBuilder.append("Directly addresses your family healthcare and medical protection goals. ");
                } else if (p.getPolicyType() == PolicyType.SAVINGS && (lowerGoals.contains("saving") || lowerGoals.contains("wealth") || lowerGoals.contains("growth") || lowerGoals.contains("invest") || lowerGoals.contains("capital") || lowerGoals.contains("return"))) {
                    reasonBuilder.append("Directly addresses your disciplined savings and capital accumulation goals. ");
                } else if (p.getPolicyType() == PolicyType.TERM && (lowerGoals.contains("income") || lowerGoals.contains("life") || lowerGoals.contains("death") || lowerGoals.contains("family protect") || lowerGoals.contains("security"))) {
                    reasonBuilder.append("Directly addresses your family security and income replacement objectives. ");
                } else if (p.getPolicyType() == PolicyType.SAVINGS && (lowerGoals.contains("income") || lowerGoals.contains("security"))) {
                    reasonBuilder.append("Provides guaranteed maturity returns and family financial security. ");
                }
            }

            if (preferredTermMonths != null && preferredTermMonths > 0) {
                int diff = Math.abs(p.getTermMonths() - preferredTermMonths);
                if (diff == 0) {
                    reasonBuilder.append("Term length aligns precisely with your goal. ");
                } else if (diff <= 36) {
                    reasonBuilder.append("Term length is close to your preferred horizon. ");
                } else if (diff <= 60) {
                    reasonBuilder.append("Term length offers a reasonable planning horizon. ");
                }
            }

            if (p.getPolicyType() == PolicyType.TERM) {
                reasonBuilder.append("Offers high-coverage financial protection and income replacement.");
            } else if (p.getPolicyType() == PolicyType.HEALTH) {
                reasonBuilder.append("Provides comprehensive medical and hospitalization coverage.");
            } else {
                reasonBuilder.append("Balances guaranteed life cover with long-term capital preservation.");
            }

            Suitability suitability = (score >= 3) ? Suitability.HIGH : (score >= 1 ? Suitability.MEDIUM : Suitability.LOW);
            scored.add(new ScoredProduct(p, score, reasonBuilder.toString(), suitability));
        }

        return scored.stream()
                .sorted(Comparator.comparingInt(ScoredProduct::score).reversed()
                        .thenComparing(sp -> sp.product().getPolicyName()))
                .limit(5)
                .toList();
    }
}
