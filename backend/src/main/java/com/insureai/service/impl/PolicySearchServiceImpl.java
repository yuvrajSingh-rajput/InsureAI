package com.insureai.service.impl;

import com.insureai.dto.response.PolicySearchResponse;
import com.insureai.entity.CustomerPolicy;
import com.insureai.entity.PremiumInstallment;
import com.insureai.mapper.PolicyMapper;
import com.insureai.repository.CustomerPolicyRepository;
import com.insureai.repository.PremiumInstallmentRepository;
import com.insureai.security.CurrentUser;
import com.insureai.service.PolicySearchService;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class PolicySearchServiceImpl implements PolicySearchService {

    private final CustomerPolicyRepository policyRepository;
    private final PremiumInstallmentRepository installmentRepository;
    private final CurrentUser currentUser;

    public PolicySearchServiceImpl(CustomerPolicyRepository policyRepository,
                                   PremiumInstallmentRepository installmentRepository,
                                   CurrentUser currentUser) {
        this.policyRepository = policyRepository;
        this.installmentRepository = installmentRepository;
        this.currentUser = currentUser;
    }

    @Override
    @Transactional(readOnly = true)
    public PolicySearchResponse search(String policyNumber, String customerName, LocalDate dateOfBirth, int page, int size) {
        String pNum = (policyNumber != null && !policyNumber.isBlank()) ? policyNumber.trim() : null;
        String cName = (customerName != null && !customerName.isBlank()) ? customerName.trim() : null;

        if (pNum == null && cName == null && dateOfBirth == null) {
            throw new IllegalArgumentException("At least one search criterion (policy number or customer name) must be provided");
        }

        if (dateOfBirth != null && pNum == null && cName == null) {
            throw new IllegalArgumentException("Date of birth cannot be searched alone. Please provide a policy number or customer name.");
        }

        int pageSize = Math.clamp(size, 1, 50);
        int pageIndex = Math.max(page, 0);
        Pageable pageable = PageRequest.of(pageIndex, pageSize, Sort.by(Sort.Direction.DESC, "createdAt"));

        Long customerIdFilter = currentUser.isAgent() ? null : currentUser.getId();

        Specification<CustomerPolicy> spec = (root, query, cb) -> {
            if (query.getResultType() != Long.class && query.getResultType() != long.class) {
                root.fetch("customer", JoinType.INNER);
                root.fetch("product", JoinType.INNER);
            }

            List<Predicate> predicates = new ArrayList<>();

            if (customerIdFilter != null) {
                predicates.add(cb.equal(root.get("customer").get("customerId"), customerIdFilter));
            }
            if (pNum != null) {
                predicates.add(cb.equal(cb.lower(root.get("policyNumber")), pNum.toLowerCase()));
            }
            if (cName != null) {
                predicates.add(cb.like(cb.lower(root.get("customer").get("fullName")), "%" + cName.toLowerCase() + "%"));
            }
            if (dateOfBirth != null) {
                predicates.add(cb.equal(root.get("customer").get("dateOfBirth"), dateOfBirth));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<CustomerPolicy> pageResult = policyRepository.findAll(spec, pageable);

        if (pageResult.isEmpty()) {
            return new PolicySearchResponse(
                    List.of(),
                    pageResult.getNumber(),
                    pageResult.getSize(),
                    pageResult.getTotalElements(),
                    pageResult.getTotalPages(),
                    Map.of(),
                    pageResult.getTotalElements() == 0
                            ? "No matching policies found for the given search criteria"
                            : "No policies found on page " + (pageIndex + 1)
            );
        }

        List<Long> policyIds = pageResult.getContent().stream().map(CustomerPolicy::getPolicyId).toList();
        List<PremiumInstallment> installments = installmentRepository.findByPolicyIds(policyIds);

        Map<Long, BigDecimal> paidByPolicy = new HashMap<>();
        Map<Long, BigDecimal> scheduledWithPenaltyByPolicy = new HashMap<>();

        for (PremiumInstallment pi : installments) {
            Long pid = pi.getPolicy().getPolicyId();
            paidByPolicy.merge(pid, pi.getPaidAmount(), BigDecimal::add);
            scheduledWithPenaltyByPolicy.merge(pid, pi.getScheduledAmount().add(pi.getPenaltyAmount()), BigDecimal::add);
        }

        List<PolicySearchResponse.PolicySearchResultItem> items = pageResult.getContent().stream()
                .map(p -> {
                    BigDecimal paid = paidByPolicy.getOrDefault(p.getPolicyId(), BigDecimal.ZERO);
                    BigDecimal total = scheduledWithPenaltyByPolicy.getOrDefault(p.getPolicyId(), p.getTotalPremiumPayable());
                    BigDecimal remaining = total.subtract(paid).max(BigDecimal.ZERO);
                    return PolicyMapper.toPolicySearchResultItem(p, paid, remaining);
                })
                .toList();

        Map<String, Long> statusSummary = items.stream()
                .collect(Collectors.groupingBy(item -> item.status().name(), Collectors.counting()));

        return new PolicySearchResponse(
                items,
                pageResult.getNumber(),
                pageResult.getSize(),
                pageResult.getTotalElements(),
                pageResult.getTotalPages(),
                statusSummary,
                "Found " + pageResult.getTotalElements() + " matching policy(ies)"
        );
    }
}
