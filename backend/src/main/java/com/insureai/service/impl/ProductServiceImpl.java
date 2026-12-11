package com.insureai.service.impl;

import com.insureai.dto.response.AvailableProductResponse;
import com.insureai.entity.CustomerPolicy;
import com.insureai.entity.InsuranceProduct;
import com.insureai.mapper.ProductMapper;
import com.insureai.repository.CustomerPolicyRepository;
import com.insureai.repository.InsuranceProductRepository;
import com.insureai.security.CurrentUser;
import com.insureai.service.ProductService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class ProductServiceImpl implements ProductService {

    private final InsuranceProductRepository productRepository;
    private final CustomerPolicyRepository policyRepository;
    private final CurrentUser currentUser;

    public ProductServiceImpl(InsuranceProductRepository productRepository,
                              CustomerPolicyRepository policyRepository,
                              CurrentUser currentUser) {
        this.productRepository = productRepository;
        this.policyRepository = policyRepository;
        this.currentUser = currentUser;
    }

    @Override
    @Transactional(readOnly = true)
    public List<AvailableProductResponse> getAvailableProducts() {
        Long customerId = currentUser.getId();
        List<InsuranceProduct> activeProducts = productRepository.findByActiveTrue();

        List<CustomerPolicy> ownedPolicies = policyRepository.findByCustomerIdWithProduct(customerId);
        Set<Long> ownedProductIds = ownedPolicies.stream()
                .map(p -> p.getProduct().getProductId())
                .collect(Collectors.toSet());

        return activeProducts.stream()
                .filter(p -> !ownedProductIds.contains(p.getProductId()))
                .map(ProductMapper::toAvailableProductResponse)
                .toList();
    }
}
