package com.insureai.repository;

import com.insureai.entity.AiRecommendationRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface AiRecommendationRequestRepository extends JpaRepository<AiRecommendationRequest, Long> {
    Optional<AiRecommendationRequest> findFirstByCustomer_CustomerIdOrderByRequestedAtDesc(Long customerId);
}
