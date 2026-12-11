package com.insureai.util;

/**
 * Shared human-readable formatting helpers for policy and product terms.
 */
public final class TermFormatter {

    private TermFormatter() {}

    public static String formatTermLabel(int months) {
        if (months % 12 == 0) {
            int years = months / 12;
            return years + (years == 1 ? " year" : " years");
        }
        return months + " months";
    }
}
