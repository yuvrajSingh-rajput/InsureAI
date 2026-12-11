package com.insureai.service;

import com.insureai.dto.response.PolicySearchResponse;

import java.time.LocalDate;

public interface PolicySearchService {

    PolicySearchResponse search(String policyNumber, String customerName, LocalDate dateOfBirth, int page, int size);
}
