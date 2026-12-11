package com.insureai.config;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class AiProfileContextTest {

    @Nested
    @SpringBootTest
    @ActiveProfiles("dev")
    @DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
    @TestPropertySource(properties = {
            "spring.ai.openai.chat.enabled=true",
            "spring.ai.openai.embedding.enabled=false",
            "spring.ai.openai.base-url=http://127.0.0.1:59999",
            "spring.ai.openai.api-key=dummy-dev-key",
            "spring.ai.openai.chat.options.model=gemini-3.1-flash-lite"
    })
    class DevProfileTest {

        @Autowired
        private ApplicationContext context;

        @Test
        @DisplayName("DEV profile boots with dummy values and exactly one ChatModel bean active (OpenAI / Gemini)")
        void devProfileHasExactlyOneChatModel() {
            Map<String, ChatModel> chatModels = context.getBeansOfType(ChatModel.class);
            assertThat(chatModels).hasSize(1);
            ChatModel activeModel = chatModels.values().iterator().next();
            assertThat(activeModel.getClass().getName()).contains("OpenAi");
        }
    }

    @Nested
    @SpringBootTest
    @ActiveProfiles("prod")
    @DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
    @TestPropertySource(properties = {
            "spring.ai.openai.chat.enabled=true",
            "spring.ai.openai.embedding.enabled=false",
            "spring.ai.openai.base-url=http://127.0.0.1:59999",
            "spring.ai.openai.api-key=dummy-prod-key",
            "spring.ai.openai.chat.options.model=gemini-3.1-flash-lite"
    })
    class ProdProfileTest {

        @Autowired
        private ApplicationContext context;

        @Test
        @DisplayName("PROD profile boots with dummy values and exactly one ChatModel bean active (OpenAI / Gemini)")
        void prodProfileHasExactlyOneChatModel() {
            Map<String, ChatModel> chatModels = context.getBeansOfType(ChatModel.class);
            assertThat(chatModels).hasSize(1);
            ChatModel activeModel = chatModels.values().iterator().next();
            assertThat(activeModel.getClass().getName()).contains("OpenAi");
        }
    }
}
