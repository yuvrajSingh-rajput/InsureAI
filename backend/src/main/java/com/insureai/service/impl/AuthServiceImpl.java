package com.insureai.service.impl;

import com.insureai.dto.request.LoginRequest;
import com.insureai.dto.response.LoginResponse;
import com.insureai.dto.response.UserProfileResponse;
import com.insureai.dto.response.UserSummary;
import com.insureai.entity.Customer;
import com.insureai.exception.ResourceNotFoundException;
import com.insureai.mapper.CustomerMapper;
import com.insureai.repository.CustomerRepository;
import com.insureai.security.CurrentUser;
import com.insureai.security.JwtService;
import com.insureai.service.AuthService;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthServiceImpl implements AuthService {

    private final AuthenticationManager authenticationManager;
    private final CustomerRepository customerRepository;
    private final JwtService jwtService;
    private final CurrentUser currentUser;

    public AuthServiceImpl(AuthenticationManager authenticationManager,
                           CustomerRepository customerRepository,
                           JwtService jwtService,
                           CurrentUser currentUser) {
        this.authenticationManager = authenticationManager;
        this.customerRepository = customerRepository;
        this.jwtService = jwtService;
        this.currentUser = currentUser;
    }

    @Override
    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.email().trim().toLowerCase(), request.password())
            );
        } catch (Exception e) {
            throw new BadCredentialsException("Invalid email or password");
        }

        Customer customer = customerRepository.findByEmailIgnoreCase(request.email().trim())
                .orElseThrow(() -> new BadCredentialsException("Invalid email or password"));

        String token = jwtService.generateToken(customer.getCustomerId(), customer.getEmail(), customer.getRole().name());
        long expiresIn = jwtService.getExpiresInSeconds();

        UserSummary summary = CustomerMapper.toUserSummary(customer);
        return LoginResponse.of(token, expiresIn, summary);
    }

    @Override
    @Transactional(readOnly = true)
    public UserProfileResponse getCurrentUserProfile() {
        Long customerId = currentUser.getId();
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found with ID: " + customerId));

        return CustomerMapper.toUserProfileResponse(customer);
    }
}
