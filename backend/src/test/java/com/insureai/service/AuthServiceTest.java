package com.insureai.service;

import com.insureai.dto.request.LoginRequest;
import com.insureai.dto.response.LoginResponse;
import com.insureai.dto.response.UserProfileResponse;
import com.insureai.entity.Customer;
import com.insureai.enums.CustomerStatus;
import com.insureai.enums.Role;
import com.insureai.repository.CustomerRepository;
import com.insureai.security.CurrentUser;
import com.insureai.security.JwtService;
import com.insureai.service.impl.AuthServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;

import java.time.LocalDate;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private AuthenticationManager authenticationManager;

    @Mock
    private CustomerRepository customerRepository;

    private JwtService jwtService;
    private Long mockCurrentUserId = 1001L;
    private CurrentUser currentUser;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        jwtService = new JwtService("test-secret-key-at-least-32-characters-long-for-jwt-testing", 60);
        currentUser = new CurrentUser() {
            @Override
            public Long getId() {
                return mockCurrentUserId;
            }
        };
        authService = new AuthServiceImpl(authenticationManager, customerRepository, jwtService, currentUser);
    }

    @Test
    @DisplayName("Successful login returns JWT token and user summary without password exposure")
    void loginSuccess() {
        Customer customer = new Customer(
                "aarav.sharma@example.com",
                "{bcrypt}$2a$10$hashedPasswordHere",
                "Aarav Sharma",
                LocalDate.of(1990, 4, 15),
                "9876501001",
                Role.CUSTOMER,
                CustomerStatus.ACTIVE);
        customer.setCustomerId(1001L);

        when(authenticationManager.authenticate(any())).thenReturn(new UsernamePasswordAuthenticationToken("test", "test"));
        when(customerRepository.findByEmailIgnoreCase("aarav.sharma@example.com")).thenReturn(Optional.of(customer));

        LoginRequest request = new LoginRequest("aarav.sharma@example.com", "Demo@1234");
        LoginResponse response = authService.login(request);

        assertThat(response).isNotNull();
        assertThat(response.accessToken()).isNotBlank();
        assertThat(jwtService.extractEmail(response.accessToken())).isEqualTo("aarav.sharma@example.com");
        assertThat(response.user().email()).isEqualTo("aarav.sharma@example.com");
        assertThat(response.user().fullName()).isEqualTo("Aarav Sharma");
        assertThat(response.user().role()).isEqualTo("CUSTOMER");
        assertThat(response.toString()).doesNotContain("hashedPassword");
    }

    @Test
    @DisplayName("Invalid credentials throws BadCredentialsException with generic message")
    void loginInvalidCredentials() {
        when(authenticationManager.authenticate(any())).thenThrow(new BadCredentialsException("Bad credentials"));

        LoginRequest request = new LoginRequest("aarav.sharma@example.com", "WrongPassword");

        assertThatThrownBy(() -> authService.login(request))
                .isInstanceOf(BadCredentialsException.class)
                .hasMessage("Invalid email or password");
    }

    @Test
    @DisplayName("Non-existent email throws BadCredentialsException without user enumeration")
    void loginNonExistentEmail() {
        when(authenticationManager.authenticate(any())).thenThrow(new BadCredentialsException("User not found"));

        LoginRequest request = new LoginRequest("unknown@example.com", "Demo@1234");

        assertThatThrownBy(() -> authService.login(request))
                .isInstanceOf(BadCredentialsException.class)
                .hasMessage("Invalid email or password");
    }

    @Test
    @DisplayName("getCurrentUserProfile returns profile for authenticated user")
    void getCurrentUserProfileSuccess() {
        Customer customer = new Customer(
                "aarav.sharma@example.com",
                "hash",
                "Aarav Sharma",
                LocalDate.of(1990, 4, 15),
                "9876501001",
                Role.CUSTOMER,
                CustomerStatus.ACTIVE);
        customer.setCustomerId(1001L);

        when(customerRepository.findById(1001L)).thenReturn(Optional.of(customer));

        UserProfileResponse profile = authService.getCurrentUserProfile();

        assertThat(profile).isNotNull();
        assertThat(profile.customerId()).isEqualTo(1001L);
        assertThat(profile.email()).isEqualTo("aarav.sharma@example.com");
        assertThat(profile.fullName()).isEqualTo("Aarav Sharma");
        assertThat(profile.role()).isEqualTo("CUSTOMER");
        assertThat(profile.toString()).doesNotContain("hash");
    }
}
