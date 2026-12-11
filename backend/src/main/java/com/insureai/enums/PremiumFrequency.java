package com.insureai.enums;

public enum PremiumFrequency {
    MONTHLY(1),
    QUARTERLY(3),
    HALF_YEARLY(6),
    YEARLY(12);

    private final int freqMonths;

    PremiumFrequency(int freqMonths) {
        this.freqMonths = freqMonths;
    }

    public int getFreqMonths() {
        return freqMonths;
    }
}
