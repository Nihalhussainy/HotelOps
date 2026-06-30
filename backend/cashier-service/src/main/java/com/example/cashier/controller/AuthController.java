package com.example.cashier.controller;

import com.example.cashier.config.AuthHelper;
import com.example.cashier.model.CashierModels.User;
import com.example.cashier.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(originPatterns = "*")
public class AuthController {

    private final UserRepository userRepository;

    public AuthController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> credentials) {
        String username = credentials.get("username");
        String password = credentials.get("password");

        if (username == null || password == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Username and password required"));
        }

        User user = userRepository.findById(username).orElse(null);
        if (user == null || !user.getPassword().equals(AuthHelper.hashPassword(password))) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Invalid username or password"));
        }

        String token = UUID.randomUUID().toString();
        AuthHelper.activeSessions.put(token, username);

        return ResponseEntity.ok(Map.of(
            "token", token,
            "username", username,
            "role", user.getRole()
        ));
    }
}
