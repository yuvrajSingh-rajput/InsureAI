package com.insureai.repository;

import com.insureai.entity.ClaimAssessment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ClaimAssessmentRepository extends JpaRepository<ClaimAssessment, Long> {
    Optional<ClaimAssessment> findByClaimClaimId(Long claimId);
}
