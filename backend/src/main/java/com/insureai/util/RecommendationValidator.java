package com.insureai.util;

import com.insureai.dto.response.AiRecommendationPlan.AiPlanItem;
import com.insureai.entity.InsuranceProduct;
import com.insureai.enums.Suitability;

import java.util.*;

public final class RecommendationValidator {

    public static final int MAX_RECOMMENDATIONS = 5;

    private RecommendationValidator() {}

    public record ValidatedRecommendation(
            InsuranceProduct product,
            int rank,
            String reason,
            Suitability suitability
    ) {}

    public static List<ValidatedRecommendation> validate(
            List<AiPlanItem> rawItems,
            Map<String, InsuranceProduct> candidatesByCode) {
        return validate(rawItems, candidatesByCode, null, null);
    }

    public static List<ValidatedRecommendation> validate(
            List<AiPlanItem> rawItems,
            Map<String, InsuranceProduct> candidatesByCode,
            String goals,
            Integer preferredTermMonths) {

        if (rawItems == null || rawItems.isEmpty() || candidatesByCode == null || candidatesByCode.isEmpty()) {
            return List.of();
        }

        List<ValidatedRecommendation> validated = new ArrayList<>();
        Set<String> seenCodes = new HashSet<>();

        for (AiPlanItem item : rawItems) {
            if (item == null || item.productCode() == null || item.productCode().isBlank()) {
                continue;
            }

            String code = item.productCode().trim();
            if (!candidatesByCode.containsKey(code)) {
                continue;
            }

            if (!seenCodes.add(code)) {
                continue;
            }

            InsuranceProduct product = candidatesByCode.get(code);
            Suitability suitability = normalizeSuitability(item.suitability());

            if (goals != null || preferredTermMonths != null) {
                int score = FallbackRanker.calculateScore(product, null, preferredTermMonths, goals);
                if (score <= 0 && suitability == Suitability.HIGH) {
                    suitability = Suitability.MEDIUM;
                } else if (score >= 3 && suitability == Suitability.LOW) {
                    suitability = Suitability.MEDIUM;
                }
            }

            String reason = normalizeReason(item.reason(), product, goals, preferredTermMonths);
            validated.add(new ValidatedRecommendation(product, 0, reason, suitability));
        }

        if (goals != null || preferredTermMonths != null) {
            validated.sort((a, b) -> {
                int suitComp = Integer.compare(suitabilityWeight(b.suitability()), suitabilityWeight(a.suitability()));
                if (suitComp != 0) {
                    return suitComp;
                }
                int scoreA = FallbackRanker.calculateScore(a.product(), null, preferredTermMonths, goals);
                int scoreB = FallbackRanker.calculateScore(b.product(), null, preferredTermMonths, goals);
                return Integer.compare(scoreB, scoreA);
            });
        }

        List<ValidatedRecommendation> result = new ArrayList<>();
        int rank = 1;
        for (ValidatedRecommendation v : validated) {
            result.add(new ValidatedRecommendation(v.product(), rank++, v.reason(), v.suitability()));
            if (result.size() >= MAX_RECOMMENDATIONS) {
                break;
            }
        }
        return result;
    }

    private static int suitabilityWeight(Suitability s) {
        if (s == null) return 1;
        return switch (s) {
            case HIGH -> 3;
            case MEDIUM -> 2;
            case LOW -> 1;
        };
    }

    public static Suitability normalizeSuitability(String raw) {
        if (raw == null || raw.isBlank()) {
            return Suitability.MEDIUM;
        }
        String upper = raw.trim().toUpperCase();
        try {
            return Suitability.valueOf(upper);
        } catch (IllegalArgumentException e) {
            return Suitability.MEDIUM;
        }
    }

    public static String normalizeReason(String raw) {
        return normalizeReason(raw, null, null, null);
    }

    public static String normalizeReason(String raw, InsuranceProduct product, String goals, Integer preferredTermMonths) {
        if (raw == null || raw.isBlank() || isTrivialReason(raw, product)) {
            return generateActuarialReason(product, goals, preferredTermMonths);
        }
        String trimmed = raw.trim();
        if (trimmed.length() > 500) {
            return trimmed.substring(0, 500);
        }
        return trimmed;
    }

    private static boolean isTrivialReason(String raw, InsuranceProduct product) {
        String lower = raw.trim().toLowerCase();
        if (lower.length() < 12) {
            return true;
        }
        if (lower.equals("high") || lower.equals("medium") || lower.equals("low") || lower.equals("yes") || lower.equals("recommended")) {
            return true;
        }
        if (product != null) {
            if (lower.equalsIgnoreCase(product.getProductCode()) || lower.equalsIgnoreCase(product.getPolicyName())) {
                return true;
            }
        }
        return false;
    }

    private static String generateActuarialReason(InsuranceProduct product, String goals, Integer preferredTermMonths) {
        if (product == null) {
            return "Recommended based on your stated coverage preferences and eligibility profile.";
        }

        StringBuilder sb = new StringBuilder();
        if (preferredTermMonths != null && preferredTermMonths > 0) {
            int diff = Math.abs(product.getTermMonths() - preferredTermMonths);
            if (diff == 0) {
                sb.append("Policy term precisely matches your target horizon. ");
            } else if (diff <= 36) {
                sb.append("Policy term closely aligns with your target planning horizon. ");
            }
        }

        if (product.getPolicyType() != null) {
            switch (product.getPolicyType()) {
                case TERM -> sb.append("Provides high-coverage pure life insurance and essential income protection for your dependents.");
                case HEALTH -> sb.append("Provides comprehensive annual hospitalization coverage and essential medical security for your family.");
                case SAVINGS -> sb.append("Balances disciplined long-term capital accumulation with guaranteed life coverage and financial security.");
                default -> sb.append("Comprehensive coverage tailored to your financial goals and eligibility criteria.");
            }
        } else {
            sb.append("Comprehensive coverage tailored to your financial goals and eligibility criteria.");
        }

        return sb.toString();
    }
}
