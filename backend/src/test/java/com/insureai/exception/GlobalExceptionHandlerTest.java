package com.insureai.exception;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;

import static org.assertj.core.api.Assertions.assertThat;

class GlobalExceptionHandlerTest {

    private GlobalExceptionHandler exceptionHandler;

    @BeforeEach
    void setUp() {
        exceptionHandler = new GlobalExceptionHandler();
    }

    @Test
    @DisplayName("IllegalArgumentException maps to HTTP 400 ProblemDetail")
    void handleIllegalArgument() {
        ProblemDetail problem = exceptionHandler.handleIllegalArgument(new IllegalArgumentException("Invalid policy state"));
        assertThat(problem.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST.value());
        assertThat(problem.getDetail()).isEqualTo("Invalid policy state");
        assertThat(problem.getTitle()).isEqualTo("Invalid Argument");
    }

    @Test
    @DisplayName("BadCredentialsException maps to HTTP 401 with 'Invalid email or password'")
    void handleBadCredentials() {
        ProblemDetail problem = exceptionHandler.handleBadCredentials(new BadCredentialsException("Internal detail"));
        assertThat(problem.getStatus()).isEqualTo(HttpStatus.UNAUTHORIZED.value());
        assertThat(problem.getDetail()).isEqualTo("Invalid email or password");
        assertThat(problem.getTitle()).isEqualTo("Authentication Failed");
    }

    @Test
    @DisplayName("AccessDeniedException maps to HTTP 403 ProblemDetail")
    void handleAccessDenied() {
        ProblemDetail problem = exceptionHandler.handleAccessDenied(new AccessDeniedException("Access denied"));
        assertThat(problem.getStatus()).isEqualTo(HttpStatus.FORBIDDEN.value());
        assertThat(problem.getTitle()).isEqualTo("Access Denied");
    }

    @Test
    @DisplayName("ResourceNotFoundException maps to HTTP 404 ProblemDetail")
    void handleResourceNotFound() {
        ProblemDetail problem = exceptionHandler.handleResourceNotFound(new ResourceNotFoundException("Customer not found"));
        assertThat(problem.getStatus()).isEqualTo(HttpStatus.NOT_FOUND.value());
        assertThat(problem.getDetail()).isEqualTo("Customer not found");
        assertThat(problem.getTitle()).isEqualTo("Resource Not Found");
    }

    @Test
    @DisplayName("DuplicateResourceException maps to HTTP 409 ProblemDetail")
    void handleDuplicateResource() {
        ProblemDetail problem = exceptionHandler.handleDuplicateResource(new DuplicateResourceException("Already registered"));
        assertThat(problem.getStatus()).isEqualTo(HttpStatus.CONFLICT.value());
        assertThat(problem.getDetail()).isEqualTo("Already registered");
        assertThat(problem.getTitle()).isEqualTo("Resource Conflict");
    }

    @Test
    @DisplayName("DataIntegrityViolationException maps to HTTP 409 ProblemDetail")
    void handleDataIntegrity() {
        ProblemDetail problem = exceptionHandler.handleDataIntegrity(new DataIntegrityViolationException("unique constraint violated"));
        assertThat(problem.getStatus()).isEqualTo(HttpStatus.CONFLICT.value());
        assertThat(problem.getTitle()).isEqualTo("Integrity Conflict");
    }

    @Test
    @DisplayName("BusinessRuleException maps to HTTP 422 ProblemDetail")
    void handleBusinessRule() {
        ProblemDetail problem = exceptionHandler.handleBusinessRule(new BusinessRuleException("Age 16 is below minimum entry age 18"));
        assertThat(problem.getStatus()).isEqualTo(HttpStatus.UNPROCESSABLE_ENTITY.value());
        assertThat(problem.getDetail()).isEqualTo("Age 16 is below minimum entry age 18");
        assertThat(problem.getTitle()).isEqualTo("Business Rule Violation");
    }

    @Test
    @DisplayName("Generic Exception maps to HTTP 500 ProblemDetail with errorId")
    void handleGenericException() {
        ProblemDetail problem = exceptionHandler.handleGenericException(new RuntimeException("Unexpected boom"));
        assertThat(problem.getStatus()).isEqualTo(HttpStatus.INTERNAL_SERVER_ERROR.value());
        assertThat(problem.getTitle()).isEqualTo("Internal Server Error");
        assertThat(problem.getProperties()).containsKey("errorId");
    }
}
