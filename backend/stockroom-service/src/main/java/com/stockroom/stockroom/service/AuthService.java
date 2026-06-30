package com.stockroom.stockroom.service;

import com.stockroom.stockroom.domain.UserAccountEntity;
import com.stockroom.stockroom.domain.UserRole;
import com.stockroom.stockroom.dto.AuthResponse;
import com.stockroom.stockroom.dto.LoginRequest;
import com.stockroom.stockroom.dto.UserResponse;
import com.stockroom.stockroom.exception.NotFoundException;
import com.stockroom.stockroom.repository.UserAccountRepository;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final UserAccountRepository userAccountRepository;
    private final PasswordEncoder passwordEncoder;
    private final Map<String, Long> activeTokens = new ConcurrentHashMap<>();

    public AuthService(UserAccountRepository userAccountRepository, PasswordEncoder passwordEncoder) {
        this.userAccountRepository = userAccountRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public AuthResponse login(LoginRequest request) {
        UserAccountEntity user = userAccountRepository.findByUsernameIgnoreCase(request.username())
                .filter(UserAccountEntity::isActive)
                .orElseThrow(() -> new NotFoundException("Invalid username or password"));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new NotFoundException("Invalid username or password");
        }

        String token = UUID.randomUUID().toString();
        activeTokens.put(token, user.getId());
        return new AuthResponse(token, toUserResponse(user));
    }

    public UserAccountEntity requireUser(String authorizationHeader) {
        String token = extractToken(authorizationHeader);
        Long userId = activeTokens.get(token);
        if (userId == null) {
            throw new NotFoundException("Unauthorized");
        }
        return userAccountRepository.findById(userId)
                .filter(UserAccountEntity::isActive)
                .orElseThrow(() -> new NotFoundException("Unauthorized"));
    }

    public UserAccountEntity requireRole(String authorizationHeader, UserRole... allowedRoles) {
        UserAccountEntity user = requireUser(authorizationHeader);
        for (UserRole allowedRole : allowedRoles) {
            if (user.getRole() == allowedRole) {
                return user;
            }
        }
        throw new com.stockroom.stockroom.exception.ForbiddenException("Forbidden");
    }

    public UserResponse toUserResponse(UserAccountEntity user) {
        return new UserResponse(user.getId(), user.getUsername(), user.getDisplayName(), user.getRole());
    }

    public String extractToken(String authorizationHeader) {
        if (authorizationHeader == null || authorizationHeader.isBlank()) {
            throw new NotFoundException("Unauthorized");
        }
        if (authorizationHeader.startsWith("Bearer ")) {
            return authorizationHeader.substring(7).trim();
        }
        return authorizationHeader.trim();
    }
}