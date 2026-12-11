package com.insureai.repository;

import com.insureai.entity.PremiumPayment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PremiumPaymentRepository extends JpaRepository<PremiumPayment, Long> {

    @Query("SELECT p FROM PremiumPayment p " +
           "JOIN FETCH p.installment i " +
           "WHERE i.policy.policyId = :policyId " +
           "ORDER BY p.paymentDate DESC, p.createdAt DESC")
    List<PremiumPayment> findPaymentHistoryByPolicyId(@Param("policyId") Long policyId);

    @Query(value = "SELECT nextval('transaction_ref_seq')", nativeQuery = true)
    Long getNextTransactionRefSequence();
}
