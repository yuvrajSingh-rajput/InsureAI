package com.insureai.controller;

import com.insureai.dto.response.DashboardSummaryResponse;
import com.insureai.service.PolicyService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/dashboard")
@Tag(name = "Dashboard", description = "Customer dashboard KPI and dues endpoints")
public class DashboardController {

    private final PolicyService policyService;

    public DashboardController(PolicyService policyService) {
        this.policyService = policyService;
    }

    @GetMapping("/summary")
    @Operation(summary = "Get dashboard summary metrics", description = "Computes active policies, sums insured, totals paid, remaining dues, and next due installment")
    public ResponseEntity<DashboardSummaryResponse> getDashboardSummary() {
        DashboardSummaryResponse summary = policyService.getDashboardSummary();
        return ResponseEntity.ok(summary);
    }
}
