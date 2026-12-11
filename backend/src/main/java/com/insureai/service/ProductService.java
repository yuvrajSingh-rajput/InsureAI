package com.insureai.service;

import com.insureai.dto.response.AvailableProductResponse;

import java.util.List;

public interface ProductService {

    List<AvailableProductResponse> getAvailableProducts();
}
