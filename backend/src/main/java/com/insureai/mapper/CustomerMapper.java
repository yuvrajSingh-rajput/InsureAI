package com.insureai.mapper;

import com.insureai.dto.response.UserProfileResponse;
import com.insureai.dto.response.UserSummary;
import com.insureai.entity.Customer;

public final class CustomerMapper {

    private CustomerMapper() {}

    public static UserSummary toUserSummary(Customer customer) {
        return new UserSummary(
                customer.getCustomerId(),
                customer.getFullName(),
                customer.getEmail(),
                customer.getRole().name(),
                customer.getDateOfBirth(),
                customer.getPhone()
        );
    }

    public static UserProfileResponse toUserProfileResponse(Customer customer) {
        return new UserProfileResponse(
                customer.getCustomerId(),
                customer.getFullName(),
                customer.getEmail(),
                customer.getDateOfBirth(),
                customer.getPhone(),
                customer.getRole().name()
        );
    }
}
