package com.insureai.dto.response;

import com.insureai.enums.ClaimStatus;
import java.util.List;

public record ClaimEligibilityResult(
    boolean policyValid,
    boolean amountValid,
    boolean premiumCompliance,
    boolean paymentDefault,
    boolean documentsVerified,
    ClaimStatus derivedStatus,
    List<String> reasons
) {}
