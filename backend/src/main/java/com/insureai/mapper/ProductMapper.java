package com.insureai.mapper;

import com.insureai.dto.response.AvailableProductResponse;
import com.insureai.entity.InsuranceProduct;
import com.insureai.util.TermFormatter;

public final class ProductMapper {

    private ProductMapper() {}

    public static AvailableProductResponse toAvailableProductResponse(InsuranceProduct product) {
        return new AvailableProductResponse(
                product.getProductCode(),
                product.getPolicyName(),
                product.getPolicyType(),
                product.getTermMonths(),
                TermFormatter.formatTermLabel(product.getTermMonths()),
                product.getSumInsured(),
                product.getPremiumFrequency(),
                product.getPremiumAmount(),
                product.getDescription(),
                product.getMinEntryAge(),
                product.getMaxEntryAge()
        );
    }
}
