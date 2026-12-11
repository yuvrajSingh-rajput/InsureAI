package com.insureai.repository;

import com.insureai.entity.InsuranceClaim;
import com.insureai.enums.ClaimStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface InsuranceClaimRepository extends JpaRepository<InsuranceClaim, Long> {

    Optional<InsuranceClaim> findByClaimNumber(String claimNumber);

    List<InsuranceClaim> findByCustomerCustomerIdOrderBySubmittedAtDesc(Long customerId);

    List<InsuranceClaim> findByClaimStatusOrderBySubmittedAtDesc(ClaimStatus status);

    @Query("SELECT c FROM InsuranceClaim c JOIN FETCH c.policy JOIN FETCH c.customer WHERE c.claimNumber = :claimNumber")
    Optional<InsuranceClaim> findByClaimNumberWithDetails(@Param("claimNumber") String claimNumber);

    @Query(value = "SELECT nextval('claim_number_seq')", nativeQuery = true)
    Long getNextClaimSequenceValue();
}
