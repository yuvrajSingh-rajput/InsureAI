package com.insureai.service;

import com.insureai.dto.request.MakePaymentRequest;
import com.insureai.dto.response.PaymentExecutionResponse;
import com.insureai.dto.response.PaymentHistoryResponse;

import java.util.List;

public interface PaymentService {

    PaymentExecutionResponse processPayment(String policyNumber, MakePaymentRequest request);

    List<PaymentHistoryResponse> getPaymentHistory(String policyNumber);
}
