package com.insureai.repository;

import com.insureai.entity.PremiumInstallment;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;

@Repository
public interface PremiumInstallmentRepository extends JpaRepository<PremiumInstallment, Long> {

    List<PremiumInstallment> findByPolicy_PolicyIdOrderByInstallmentNumberAsc(Long policyId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT i FROM PremiumInstallment i WHERE i.installmentId IN :ids ORDER BY i.installmentId ASC")
    List<PremiumInstallment> findByIdInWithPessimisticWriteLock(@Param("ids") List<Long> ids);

    @Query("SELECT COALESCE(SUM(i.paidAmount), 0) FROM PremiumInstallment i WHERE i.policy.policyId = :policyId")
    BigDecimal getTotalPaidByPolicyId(@Param("policyId") Long policyId);

    @Query("SELECT COALESCE(SUM(i.scheduledAmount + i.penaltyAmount), 0) FROM PremiumInstallment i WHERE i.policy.policyId = :policyId")
    BigDecimal getTotalPayableWithPenaltyByPolicyId(@Param("policyId") Long policyId);

    @Query("SELECT i FROM PremiumInstallment i WHERE i.policy.policyId IN :policyIds")
    List<PremiumInstallment> findByPolicyIds(@Param("policyIds") List<Long> policyIds);
}
