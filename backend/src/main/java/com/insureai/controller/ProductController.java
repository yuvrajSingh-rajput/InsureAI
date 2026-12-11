package com.insureai.controller;

import com.insureai.dto.response.AvailableProductResponse;
import com.insureai.service.ProductService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/products")
@Tag(name = "Product Catalog", description = "Available insurance products catalog endpoints")
public class ProductController {

    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    @GetMapping("/available")
    @Operation(summary = "Get available products for registration", description = "Returns active catalog products excluding those already owned by the authenticated customer")
    public ResponseEntity<List<AvailableProductResponse>> getAvailableProducts() {
        List<AvailableProductResponse> products = productService.getAvailableProducts();
        return ResponseEntity.ok(products);
    }
}
