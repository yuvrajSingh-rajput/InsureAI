package com.insureai.config;

import com.insureai.service.ClaimEligibilityEngine;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;

@Configuration
public class ApplicationConfig {

    @Bean
    public Clock clock() {
        return Clock.systemDefaultZone();
    }

    @Bean
    public ClaimEligibilityEngine claimEligibilityEngine(Clock clock) {
        return new ClaimEligibilityEngine(clock);
    }
}
