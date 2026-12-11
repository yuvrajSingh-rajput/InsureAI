package com.insureai.service;

import com.insureai.dto.request.MakePaymentRequest;
import com.insureai.dto.response.PaymentExecutionResponse;
import com.insureai.entity.Customer;
import com.insureai.entity.CustomerPolicy;
import com.insureai.entity.PremiumInstallment;
import com.insureai.enums.CustomerStatus;
import com.insureai.enums.PaymentMethod;
import com.insureai.enums.PaymentStatus;
import com.insureai.enums.PolicyStatus;
import com.insureai.enums.Role;
import com.insureai.exception.BusinessRuleException;
import com.insureai.exception.DuplicateResourceException;
import com.insureai.repository.CustomerPolicyRepository;
import com.insureai.repository.PremiumInstallmentRepository;
import com.insureai.repository.PremiumPaymentRepository;
import com.insureai.security.CurrentUser;
import com.insureai.service.impl.PaymentServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PaymentServiceTest {

    @Mock
    private CustomerPolicyRepository policyRepository;

    @Mock
    private PremiumInstallmentRepository installmentRepository;

    @Mock
    private PremiumPaymentRepository paymentRepository;

    private CurrentUser currentUser;
    private Clock fixedClock;
    private PaymentService paymentService;

    private Customer customer;
    private CustomerPolicy policy;
    private PremiumInstallment installment;

    @BeforeEach
    void setUp() {
        fixedClock = Clock.fixed(Instant.parse("2026-11-26T12:00:00Z"), ZoneId.of("UTC"));
        currentUser = new CurrentUser() {
            @Override
            public Long getId() {
                return 1001L;
            }

            @Override
            public boolean isAgent() {
                return false;
            }
        };

        paymentService = new PaymentServiceImpl(policyRepository, installmentRepository, paymentRepository, currentUser, fixedClock);

        customer = new Customer("aarav.sharma@example.com", "hash", "Aarav Sharma", LocalDate.of(1990, 4, 15), "9876501001", Role.CUSTOMER, CustomerStatus.ACTIVE);
        customer.setCustomerId(1001L);

        policy = new CustomerPolicy();
        policy.setPolicyId(3001L);
        policy.setPolicyNumber("HDP-2026-0001");
        policy.setCustomer(customer);
        policy.setStatus(PolicyStatus.ACTIVE);

        installment = new PremiumInstallment();
        installment.setInstallmentId(4003L);
        installment.setPolicy(policy);
        installment.setInstallmentNumber(3);
        installment.setDueDate(LocalDate.of(2027, 1, 20));
        installment.setGracePeriodEndDate(LocalDate.of(2027, 2, 20));
        installment.setScheduledAmount(new BigDecimal("1250.00"));
        installment.setPenaltyAmount(BigDecimal.ZERO);
        installment.setPaidAmount(BigDecimal.ZERO);
        installment.setPaymentStatus(PaymentStatus.PENDING);
    }

    @Test
    @DisplayName("Process payment clears installment, generates TXN-HD-000004, and preserves immutability")
    void processPaymentSuccess() {
        when(policyRepository.findByPolicyNumberWithDetails("HDP-2026-0001")).thenReturn(Optional.of(policy));
        when(installmentRepository.findByIdInWithPessimisticWriteLock(List.of(4003L))).thenReturn(List.of(installment));
        when(paymentRepository.getNextTransactionRefSequence()).thenReturn(4L);
        when(installmentRepository.findByPolicy_PolicyIdOrderByInstallmentNumberAsc(3001L)).thenReturn(List.of(installment));

        MakePaymentRequest req = new MakePaymentRequest(
                PaymentMethod.UPI,
                List.of(new MakePaymentRequest.InstallmentPaymentItem(4003L, new BigDecimal("1250.00")))
        );

        PaymentExecutionResponse resp = paymentService.processPayment("HDP-2026-0001", req);

        assertThat(resp).isNotNull();
        assertThat(resp.transactionReferences()).containsExactly("TXN-HD-000004");
        assertThat(resp.totalPaidInTransaction()).isEqualByComparingTo(new BigDecimal("1250.00"));
        assertThat(installment.getPaymentStatus()).isEqualTo(PaymentStatus.PAID);
        assertThat(installment.getPaidAmount()).isEqualByComparingTo(new BigDecimal("1250.00"));

        verify(paymentRepository).save(any());
        verify(installmentRepository).save(installment);
    }

    @Test
    @DisplayName("Reject paying an installment that is already fully PAID")
    void rejectPaymentOnAlreadyPaidInstallment() {
        installment.setPaymentStatus(PaymentStatus.PAID);
        installment.setPaidAmount(new BigDecimal("1250.00"));

        when(policyRepository.findByPolicyNumberWithDetails("HDP-2026-0001")).thenReturn(Optional.of(policy));
        when(installmentRepository.findByIdInWithPessimisticWriteLock(List.of(4003L))).thenReturn(List.of(installment));

        MakePaymentRequest req = new MakePaymentRequest(
                PaymentMethod.NET_BANKING,
                List.of(new MakePaymentRequest.InstallmentPaymentItem(4003L, new BigDecimal("1250.00")))
        );

        assertThatThrownBy(() -> paymentService.processPayment("HDP-2026-0001", req))
                .isInstanceOf(DuplicateResourceException.class)
                .hasMessageContaining("already fully paid");
    }

    @Test
    @DisplayName("Reject payment amount exceeding outstanding balance")
    void rejectOverpayment() {
        when(policyRepository.findByPolicyNumberWithDetails("HDP-2026-0001")).thenReturn(Optional.of(policy));
        when(installmentRepository.findByIdInWithPessimisticWriteLock(List.of(4003L))).thenReturn(List.of(installment));

        MakePaymentRequest req = new MakePaymentRequest(
                PaymentMethod.CARD,
                List.of(new MakePaymentRequest.InstallmentPaymentItem(4003L, new BigDecimal("2000.00")))
        );

        assertThatThrownBy(() -> paymentService.processPayment("HDP-2026-0001", req))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("exceeds outstanding balance");
    }

    @Test
    @DisplayName("When all installments are PAID, policy status transitions to FULLY_PAID")
    void policyTransitionsToFullyPaid() {
        when(policyRepository.findByPolicyNumberWithDetails("HDP-2026-0001")).thenReturn(Optional.of(policy));
        when(installmentRepository.findByIdInWithPessimisticWriteLock(List.of(4003L))).thenReturn(List.of(installment));
        when(paymentRepository.getNextTransactionRefSequence()).thenReturn(5L);
        when(installmentRepository.findByPolicy_PolicyIdOrderByInstallmentNumberAsc(3001L)).thenReturn(List.of(installment));

        MakePaymentRequest req = new MakePaymentRequest(
                PaymentMethod.CARD,
                List.of(new MakePaymentRequest.InstallmentPaymentItem(4003L, new BigDecimal("1250.00")))
        );

        paymentService.processPayment("HDP-2026-0001", req);

        assertThat(policy.getStatus()).isEqualTo(PolicyStatus.FULLY_PAID);
        verify(policyRepository).save(policy);
    }
}
