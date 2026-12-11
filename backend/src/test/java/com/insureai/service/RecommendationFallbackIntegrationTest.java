package com.insureai.service;

import com.insureai.dto.request.LoginRequest;
import com.insureai.dto.request.RecommendationRequest;
import com.insureai.dto.response.LoginResponse;
import com.insureai.dto.response.RecommendationResponse;
import com.insureai.enums.GenerationSource;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.*;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.TestPropertySource;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
@TestPropertySource(properties = {
        "spring.ai.openai.base-url=http://127.0.0.1:59999",
        "spring.ai.openai.api-key=dummy-test-key",
        "spring.ai.openai.chat.options.model=dummy-model"
})
class RecommendationFallbackIntegrationTest {

    @Autowired
    private TestRestTemplate restTemplate;

    @Autowired
    private AuthService authService;

    @Test
    @DisplayName("Verify: App with dummy API key / unreachable endpoint gracefully falls back for Rohan (1003)")
    void testFallbackForRohanWithDummyApiKey() {
        // 1. Authenticate as Rohan Verma (Customer 1003)
        LoginResponse loginResponse = authService.login(new LoginRequest("rohan.verma@example.com", "Demo@1234"));
        assertThat(loginResponse).isNotNull();
        String token = loginResponse.accessToken();

        // 2. Make recommendation request with Bearer token
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(token);
        headers.setContentType(MediaType.APPLICATION_JSON);

        RecommendationRequest request = new RecommendationRequest(null, "Comprehensive family coverage and savings", 120, null);
        HttpEntity<RecommendationRequest> entity = new HttpEntity<>(request, headers);

        ResponseEntity<RecommendationResponse> response = restTemplate.exchange(
                "/api/v1/recommendations",
                HttpMethod.POST,
                entity,
                RecommendationResponse.class
        );

        // 3. Verify HTTP 200 OK (never 500) and Source = FALLBACK
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        RecommendationResponse body = response.getBody();
        assertThat(body).isNotNull();
        assertThat(body.source()).isEqualTo(GenerationSource.FALLBACK);
        assertThat(body.recommendations()).isNotEmpty();

        // Rohan has 0 existing policies and is eligible for all 3 products
        assertThat(body.recommendations().stream().map(RecommendationResponse.RecommendationItemDto::productCode))
                .containsAnyOf("HD-TERM-001", "HD-HEALTH-001", "HD-SAV-001");
    }
}
