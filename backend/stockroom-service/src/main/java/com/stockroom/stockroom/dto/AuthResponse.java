package com.stockroom.stockroom.dto;

public record AuthResponse(
        String token,
        UserResponse user
) {
}