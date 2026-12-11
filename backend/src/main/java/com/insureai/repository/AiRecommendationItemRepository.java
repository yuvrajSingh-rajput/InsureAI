package com.insureai.repository;

import com.insureai.entity.AiRecommendationItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AiRecommendationItemRepository extends JpaRepository<AiRecommendationItem, Long> {

    @Query("SELECT item FROM AiRecommendationItem item " +
           "JOIN FETCH item.product " +
           "WHERE item.request.recommendationRequestId = :requestId " +
           "ORDER BY item.rankOrder ASC")
    List<AiRecommendationItem> findByRequestIdWithProduct(@Param("requestId") Long requestId);
}
