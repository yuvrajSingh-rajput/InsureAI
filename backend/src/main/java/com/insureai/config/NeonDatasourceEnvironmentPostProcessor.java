package com.insureai.config;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.context.config.ConfigDataEnvironmentPostProcessor;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.Ordered;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;
import org.springframework.util.StringUtils;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Translates Neon-style libpq connection URLs (DATABASE_URL or NEON_DB_POSTGRES_URL)
 * into Spring Boot JDBC properties when configured in environment or .env files.
 */
public class NeonDatasourceEnvironmentPostProcessor implements EnvironmentPostProcessor, Ordered {

    private static final String PROPERTY_SOURCE_NAME = "neonDatasource";

    @Override
    public int getOrder() {
        return ConfigDataEnvironmentPostProcessor.ORDER + 10;
    }

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        String rawUrl = firstNonBlank(
                environment.getProperty("DATABASE_URL"),
                environment.getProperty("NEON_DB_POSTGRES_URL")
        );

        if (!StringUtils.hasText(rawUrl)) {
            return;
        }

        ParsedJdbc parsed = parsePostgresUri(rawUrl);
        if (parsed == null) {
            return;
        }

        Map<String, Object> props = new LinkedHashMap<>();
        props.put("spring.datasource.url", parsed.jdbcUrl());
        if (parsed.username() != null) {
            props.put("spring.datasource.username", parsed.username());
        }
        if (parsed.password() != null) {
            props.put("spring.datasource.password", parsed.password());
        }

        environment.getPropertySources().addFirst(new MapPropertySource(PROPERTY_SOURCE_NAME, props));
    }

    private record ParsedJdbc(String jdbcUrl, String username, String password) {}

    private static ParsedJdbc parsePostgresUri(String rawUrl) {
        if (!StringUtils.hasText(rawUrl)) {
            return null;
        }

        String trimmed = stripWrappingQuotes(rawUrl.trim());
        if (!trimmed.startsWith("postgres://") && !trimmed.startsWith("postgresql://")) {
            return null;
        }

        try {
            URI uri = URI.create(trimmed);
            String host = uri.getHost();
            if (!StringUtils.hasText(host)) {
                return null;
            }

            int port = uri.getPort() > 0 ? uri.getPort() : 5432;
            String path = uri.getPath();
            String database = (StringUtils.hasText(path) && path.startsWith("/")) ? path.substring(1) : path;
            if (!StringUtils.hasText(database)) {
                database = "neondb";
            }

            String jdbcUrl = buildJdbcUrl(host, port, database, uri.getRawQuery());
            String username = null;
            String password = null;

            String userInfo = uri.getRawUserInfo();
            if (StringUtils.hasText(userInfo)) {
                int colonIdx = userInfo.indexOf(':');
                if (colonIdx >= 0) {
                    username = URLDecoder.decode(userInfo.substring(0, colonIdx), StandardCharsets.UTF_8);
                    password = URLDecoder.decode(userInfo.substring(colonIdx + 1), StandardCharsets.UTF_8);
                } else {
                    username = URLDecoder.decode(userInfo, StandardCharsets.UTF_8);
                }
            }

            return new ParsedJdbc(jdbcUrl, username, password);
        } catch (IllegalArgumentException ignored) {
            return null;
        }
    }

    private static String stripWrappingQuotes(String value) {
        if (value.length() >= 2) {
            char first = value.charAt(0);
            char last = value.charAt(value.length() - 1);
            if ((first == '"' && last == '"') || (first == '\'' && last == '\'')) {
                return value.substring(1, value.length() - 1).trim();
            }
        }
        return value;
    }

    private static String buildJdbcUrl(String host, int port, String database, String rawQuery) {
        StringBuilder sb = new StringBuilder("jdbc:postgresql://")
                .append(host)
                .append(':')
                .append(port)
                .append('/')
                .append(database);

        StringBuilder queryBuilder = new StringBuilder();
        boolean hasSslMode = false;
        boolean hasConnectTimeout = false;
        boolean hasPrepareThreshold = false;
        if (StringUtils.hasText(rawQuery)) {
            for (String param : rawQuery.split("&")) {
                if (!StringUtils.hasText(param)) {
                    continue;
                }
                String key = param.contains("=") ? param.substring(0, param.indexOf('=')) : param;
                // pgjdbc does not accept libpq's snake_case channel_binding parameter directly
                if ("channel_binding".equalsIgnoreCase(key)) {
                    continue;
                }
                if ("sslmode".equalsIgnoreCase(key)) {
                    hasSslMode = true;
                } else if ("connectTimeout".equalsIgnoreCase(key)) {
                    hasConnectTimeout = true;
                } else if ("prepareThreshold".equalsIgnoreCase(key)) {
                    hasPrepareThreshold = true;
                }
                if (!queryBuilder.isEmpty()) {
                    queryBuilder.append('&');
                }
                queryBuilder.append(param);
            }
        }

        if (!hasSslMode) {
            if (!queryBuilder.isEmpty()) {
                queryBuilder.append('&');
            }
            queryBuilder.append("sslmode=require");
        }
        if (!hasConnectTimeout) {
            queryBuilder.append("&connectTimeout=30&socketTimeout=60&tcpKeepAlive=true");
        }
        if (!hasPrepareThreshold && host.contains("-pooler")) {
            queryBuilder.append("&prepareThreshold=0");
        }

        if (!queryBuilder.isEmpty()) {
            sb.append('?').append(queryBuilder);
        }
        return sb.toString();
    }

    private static String firstNonBlank(String first, String second) {
        if (StringUtils.hasText(first)) {
            return first;
        }
        return StringUtils.hasText(second) ? second : null;
    }
}
