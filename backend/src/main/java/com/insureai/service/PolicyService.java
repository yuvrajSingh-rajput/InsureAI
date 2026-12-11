package com.insureai.service;

import com.insureai.dto.request.PolicyRegistrationRequest;
import com.insureai.dto.response.DashboardSummaryResponse;
import com.insureai.dto.response.MyPolicyResponse;
import com.insureai.dto.response.PolicyDetailResponse;
import com.insureai.dto.response.PolicyRegistrationResponse;
import com.insureai.dto.response.RegistrationPreviewResponse;

import java.time.LocalDate;
import java.util.List;

public interface PolicyService {

    List<MyPolicyResponse> getMyPolicies();

    DashboardSummaryResponse getDashboardSummary();

    RegistrationPreviewResponse getRegistrationPreview(String productCode, LocalDate requestedStartDate);

    PolicyRegistrationResponse registerPolicy(PolicyRegistrationRequest request);

    PolicyDetailResponse getPolicyDetail(String policyNumber);
}
