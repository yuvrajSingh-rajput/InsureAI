package com.insureai.security;

public record AuthenticatedUser(Long customerId, String email, String role) {
    public boolean hasRole(String targetRole) {
        return this.role != null && this.role.equalsIgnoreCase(targetRole);
    }
}
