package com.insureai.controller;

import com.insureai.dto.request.MakePaymentRequest;
import com.insureai.dto.response.PaymentExecutionResponse;
import com.insureai.dto.response.PaymentHistoryResponse;
import com.insureai.service.PaymentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/policies/{policyNumber}/payments")
@Tag(name = "Premium Payments", description = "Installment premium payment processing and audit history endpoints")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping
    @Operation(summary = "Process installment payment(s)", description = "All-or-nothing transactional payment with pessimistic locking and automated penalty calculation")
    public ResponseEntity<PaymentExecutionResponse> processPayment(
            @PathVariable("policyNumber") String policyNumber,
            @Valid @RequestBody MakePaymentRequest request) {
        PaymentExecutionResponse response = paymentService.processPayment(policyNumber, request);
        return ResponseEntity.ok(response);
    }

    @GetMapping
    @Operation(summary = "Get policy payment audit history", description = "Returns full payment history for the given policy, sorted newest first")
    public ResponseEntity<List<PaymentHistoryResponse>> getPaymentHistory(
            @PathVariable("policyNumber") String policyNumber) {
        List<PaymentHistoryResponse> history = paymentService.getPaymentHistory(policyNumber);
        return ResponseEntity.ok(history);
    }
}
