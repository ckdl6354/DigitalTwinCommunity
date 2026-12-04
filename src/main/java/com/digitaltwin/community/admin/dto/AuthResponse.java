package com.digitaltwin.community.admin.dto;

import lombok.Getter;

@Getter
public class AuthResponse {

    private final boolean authenticated;
    private final String message;
    private final String username;
    private final String role;

    public AuthResponse(
            boolean authenticated,
            String message,
            String username,
            String role) {

        this.authenticated = authenticated;
        this.message = message;
        this.username = username;
        this.role = role;
    }
}