package com.insureai.util;

import java.math.BigDecimal;
import java.math.RoundingMode;

public final class PremiumCalculator {

    private PremiumCalculator() {}

    public static int calculateInstallmentCount(int termMonths, int freqMonths) {
        if (termMonths <= 0 || freqMonths <= 0) {
            throw new IllegalArgumentException("Term months and frequency months must be positive");
        }
        if (termMonths % freqMonths != 0) {
            throw new IllegalArgumentException("Term months (" + termMonths + ") must be divisible by frequency months (" + freqMonths + ")");
        }
        return termMonths / freqMonths;
    }

    public static BigDecimal calculateTotalPremiumPayable(BigDecimal premiumAmount, int installmentCount) {
        if (premiumAmount == null || premiumAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Premium amount must be positive");
        }
        if (installmentCount <= 0) {
            throw new IllegalArgumentException("Installment count must be positive");
        }
        return premiumAmount.multiply(BigDecimal.valueOf(installmentCount)).setScale(2, RoundingMode.HALF_UP);
    }
}
