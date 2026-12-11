package com.insureai.controller;

import com.insureai.dto.request.PolicyRegistrationRequest;
import com.insureai.dto.response.MyPolicyResponse;
import com.insureai.dto.response.PolicyDetailResponse;
import com.insureai.dto.response.PolicyRegistrationResponse;
import com.insureai.dto.response.RegistrationPreviewResponse;
import com.insureai.service.PolicyService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/policies")
@Tag(name = "Policy Management", description = "Customer policy registration, viewing, and schedule endpoints")
public class PolicyController {

    private final PolicyService policyService;

    public PolicyController(PolicyService policyService) {
        this.policyService = policyService;
    }

    @GetMapping("/mine")
    @Operation(summary = "Get all policies registered by the logged-in customer")
    public ResponseEntity<List<MyPolicyResponse>> getMyPolicies() {
        List<MyPolicyResponse> policies = policyService.getMyPolicies();
        return ResponseEntity.ok(policies);
    }

    @GetMapping("/registration-preview")
    @Operation(summary = "Preview policy registration parameters and schedule before submission")
    public ResponseEntity<RegistrationPreviewResponse> getRegistrationPreview(
            @RequestParam("productCode") String productCode,
            @RequestParam(value = "startDate", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate) {
        RegistrationPreviewResponse preview = policyService.getRegistrationPreview(productCode, startDate);
        return ResponseEntity.ok(preview);
    }

    @PostMapping
    @Operation(summary = "Register a new insurance policy", description = "Atomically creates policy, generates policy number, and generates all installments")
    public ResponseEntity<PolicyRegistrationResponse> registerPolicy(@Valid @RequestBody PolicyRegistrationRequest request) {
        PolicyRegistrationResponse response = policyService.registerPolicy(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/{policyNumber}")
    @Operation(summary = "Get full policy details and installment schedule")
    public ResponseEntity<PolicyDetailResponse> getPolicyDetail(@PathVariable("policyNumber") String policyNumber) {
        PolicyDetailResponse response = policyService.getPolicyDetail(policyNumber);
        return ResponseEntity.ok(response);
    }
}
