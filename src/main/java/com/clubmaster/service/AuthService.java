package com.clubmaster.service;

import com.clubmaster.dto.ApiResponse;
import com.clubmaster.dto.LoginRequest;
import com.clubmaster.dto.RegisterRequest;
import com.clubmaster.entity.Role;
import com.clubmaster.entity.User;
import com.clubmaster.repository.RoleRepository;
import com.clubmaster.repository.UserRepository;
import com.clubmaster.security.JwtUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;

@Service
public class AuthService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private AuthenticationManager authenticationManager;

    @Autowired
    private JwtUtils jwtUtils;

    public ApiResponse<?> register(RegisterRequest request) {
        if (userRepository.findByEmail(request.getEmail()).isPresent()) {
            return ApiResponse.error("Email already registered");
        }
        if (userRepository.findByPhone(request.getPhone()).isPresent()) {
            return ApiResponse.error("Phone number already registered");
        }

        Role customerRole = roleRepository.findByName("CUSTOMER")
                .orElseThrow(() -> new RuntimeException("Default role not found"));

        User user = User.builder()
                .fullName(request.getFullName())
                .email(request.getEmail())
                .phone(request.getPhone())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(customerRole)
                .loyaltyPoints(0)
                .totalSpent(0.0)
                .isActive(true)
                .build();

        userRepository.save(user);

        String token = jwtUtils.generateToken(user.getEmail(), user.getRole().getName());

        Map<String, Object> data = new HashMap<>();
        data.put("token", token);
        data.put("email", user.getEmail());
        data.put("name", user.getFullName());
        data.put("role", user.getRole().getName());

        return ApiResponse.success("Registration successful", data);
    }

    public ApiResponse<?> login(LoginRequest request) {
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword())
            );

            User user = userRepository.findByEmail(request.getEmail())
                    .orElseThrow(() -> new RuntimeException("User not found"));

            String token = jwtUtils.generateToken(user.getEmail(), user.getRole().getName());

            Map<String, Object> data = new HashMap<>();
            data.put("token", token);
            data.put("id", user.getId());
            data.put("email", user.getEmail());
            data.put("name", user.getFullName());
            data.put("role", user.getRole().getName());
            data.put("loyaltyPoints", user.getLoyaltyPoints());

            return ApiResponse.success("Login successful", data);
        } catch (Exception e) {
            return ApiResponse.error("Invalid email or password");
        }
    }
}
