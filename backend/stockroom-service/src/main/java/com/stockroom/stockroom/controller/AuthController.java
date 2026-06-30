package com.stockroom.stockroom.controller;

import com.stockroom.stockroom.dto.AuthResponse;
import com.stockroom.stockroom.dto.LoginRequest;
import com.stockroom.stockroom.dto.UserResponse;
import com.stockroom.stockroom.service.Phase1Service;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final Phase1Service phase1Service;

    public AuthController(Phase1Service phase1Service) {
        this.phase1Service = phase1Service;
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return phase1Service.login(request);
    }

    @GetMapping("/me")
    public UserResponse me(@RequestHeader(name = "Authorization") String authorization) {
        return phase1Service.me(authorization);
    }
}
