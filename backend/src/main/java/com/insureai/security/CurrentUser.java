package com.insureai.security;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component
public class CurrentUser {

    public AuthenticatedUser get() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || !(auth.getPrincipal() instanceof AuthenticatedUser user)) {
            throw new AccessDeniedException("User is not authenticated");
        }
        return user;
    }

    public Long getId() {
        return get().customerId();
    }

    public String getEmail() {
        return get().email();
    }

    public String getRole() {
        return get().role();
    }

    public boolean isAgent() {
        return get().hasRole("AGENT");
    }
}
