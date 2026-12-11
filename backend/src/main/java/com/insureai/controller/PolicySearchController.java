package com.insureai.controller;

import com.insureai.dto.response.PolicySearchResponse;
import com.insureai.service.PolicySearchService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/policies")
@Tag(name = "Policy Search", description = "Multi-criteria policy search with role-based scoping (FR-5)")
public class PolicySearchController {

    private final PolicySearchService searchService;

    public PolicySearchController(PolicySearchService searchService) {
        this.searchService = searchService;
    }

    @GetMapping("/search")
    @Operation(summary = "Search policies by number, customer name, or policy number + DOB",
               description = "Enforces role scoping: Customers view only their policies; Agents can search across all customers")
    public ResponseEntity<PolicySearchResponse> searchPolicies(
            @RequestParam(value = "policyNumber", required = false) String policyNumber,
            @RequestParam(value = "customerName", required = false) String customerName,
            @RequestParam(value = "dateOfBirth", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateOfBirth,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "10") int size) {
        PolicySearchResponse response = searchService.search(policyNumber, customerName, dateOfBirth, page, size);
        return ResponseEntity.ok(response);
    }
}
