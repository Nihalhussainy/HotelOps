package com.stockroom.stockroom.dto;

import com.stockroom.stockroom.domain.UserRole;

public record UserResponse(
        Long id,
        String username,
        String displayName,
        UserRole role
) {
}