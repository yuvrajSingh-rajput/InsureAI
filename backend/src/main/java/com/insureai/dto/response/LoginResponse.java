package com.insureai.dto.response;

public record LoginResponse(
        String accessToken,
        String tokenType,
        long expiresInSeconds,
        UserSummary user
) {
    public static LoginResponse of(String token, long expiresIn, UserSummary user) {
        return new LoginResponse(token, "Bearer", expiresIn, user);
    }
}
