package com.insureai.repository;

import com.insureai.entity.InsuranceProduct;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface InsuranceProductRepository extends JpaRepository<InsuranceProduct, Long> {
    List<InsuranceProduct> findByActiveTrue();
    Optional<InsuranceProduct> findByProductCodeAndActiveTrue(String productCode);
    Optional<InsuranceProduct> findByProductCode(String productCode);
}
