package com.insureai.repository;

import com.insureai.entity.CustomerPolicy;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CustomerPolicyRepository
        extends JpaRepository<CustomerPolicy, Long>, JpaSpecificationExecutor<CustomerPolicy> {

    @Query("SELECT p FROM CustomerPolicy p JOIN FETCH p.product WHERE p.customer.customerId = :customerId ORDER BY p.createdAt DESC")
    List<CustomerPolicy> findByCustomerIdWithProduct(@Param("customerId") Long customerId);

    boolean existsByCustomer_CustomerIdAndProduct_ProductId(Long customerId, Long productId);

    @Query("SELECT p FROM CustomerPolicy p JOIN FETCH p.product JOIN FETCH p.customer WHERE p.policyNumber = :policyNumber")
    Optional<CustomerPolicy> findByPolicyNumberWithDetails(@Param("policyNumber") String policyNumber);

    Optional<CustomerPolicy> findByPolicyNumber(String policyNumber);

    @Query(value = "SELECT nextval('policy_number_seq')", nativeQuery = true)
    Long getNextPolicyNumberSequence();
}
