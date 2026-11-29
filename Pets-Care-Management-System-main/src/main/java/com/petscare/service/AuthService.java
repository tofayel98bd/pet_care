package com.petscare.service;

import com.petscare.dto.AuthDtos.*;
import com.petscare.entity.*;
import com.petscare.repository.*;
import com.petscare.security.JwtService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;
    private final RefreshTokenRepository refreshTokenRepo;
    private final AdminRepository adminRepo;
    private final EmployeeRepository employeeRepo;
    private final RescueTeamRepository rescueRepo;
    private final CustomerRepository customerRepo;
    private final long refreshExpirationMs;
    private final SecureRandom secureRandom = new SecureRandom();

    public AuthService(
            AuthenticationManager authenticationManager,
            JwtService jwtService,
            PasswordEncoder passwordEncoder,
            RefreshTokenRepository refreshTokenRepo,
            AdminRepository adminRepo,
            EmployeeRepository employeeRepo,
            RescueTeamRepository rescueRepo,
            CustomerRepository customerRepo,
            @Value("${app.jwt.refresh-expiration-ms:604800000}") long refreshExpirationMs) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.passwordEncoder = passwordEncoder;
        this.refreshTokenRepo = refreshTokenRepo;
        this.adminRepo = adminRepo;
        this.employeeRepo = employeeRepo;
        this.rescueRepo = rescueRepo;
        this.customerRepo = customerRepo;
        this.refreshExpirationMs = refreshExpirationMs;
    }

    public record TokenPair(AuthResponse response, String rawRefreshToken) {}

    @Transactional
    public TokenPair login(LoginRequest request) {
        Authentication auth = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.username(), request.password()));

        UserInfo user = resolveUserInfo(auth.getName());
        return issueTokenPair(user, UUID.randomUUID().toString());
    }

    @Transactional
    public TokenPair registerCustomer(RegisterRequest request) {
        if (usernameExists(request.username())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Username already exists");
        }

        Customer customer = new Customer();
        customer.setFirstName(request.firstName().trim());
        customer.setLastName(request.lastName().trim());
        customer.setUsername(request.username().trim());
        customer.setPassword(passwordEncoder.encode(request.password()));
        customer.setPhone(request.phone());
        customer.setEmail(request.email());
        customer.setGender(request.gender());

        Customer saved = customerRepo.save(customer);
        UserInfo user = new UserInfo(saved.getId(), saved.getUsername(), "CUSTOMER", saved.getFirstName(), saved.getLastName());
        return issueTokenPair(user, UUID.randomUUID().toString());
    }

    @Transactional
    public TokenPair refresh(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Missing refresh token");
        }

        String hash = sha256(rawRefreshToken);
        RefreshToken existing = refreshTokenRepo.findByTokenHash(hash)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid refresh token"));

        if (existing.isRevoked()) {
            // Reuse detection: revoke entire token family immediately
            refreshTokenRepo.revokeFamily(existing.getFamilyId());
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Refresh token reuse detected");
        }

        if (existing.getExpiresAt().isBefore(Instant.now())) {
            existing.setRevoked(true);
            refreshTokenRepo.save(existing);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Refresh token expired");
        }

        existing.setRevoked(true);
        refreshTokenRepo.save(existing);

        UserInfo user = resolveUserInfo(existing.getUsername());
        return issueTokenPair(user, existing.getFamilyId());
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            return;
        }
        refreshTokenRepo.findByTokenHash(sha256(rawRefreshToken))
                .ifPresent(token -> refreshTokenRepo.revokeFamily(token.getFamilyId()));
    }

    public UserInfo resolveUserInfo(String username) {
        var admin = adminRepo.findByUsername(username);
        if (admin.isPresent()) {
            Admin a = admin.get();
            return new UserInfo(a.getId(), a.getUsername(), "ADMIN", a.getFirstName(), a.getLastName());
        }
        var employee = employeeRepo.findByUsername(username);
        if (employee.isPresent()) {
            Employee e = employee.get();
            return new UserInfo(e.getId(), e.getUsername(), "DOCTOR", e.getFirstName(), e.getLastName());
        }
        var rescue = rescueRepo.findByUsername(username);
        if (rescue.isPresent()) {
            RescueTeam r = rescue.get();
            return new UserInfo(r.getId(), r.getUsername(), "RESCUE", r.getFirstName(), r.getLastName());
        }
        var customer = customerRepo.findByUsername(username);
        if (customer.isPresent()) {
            Customer c = customer.get();
            return new UserInfo(c.getId(), c.getUsername(), "CUSTOMER", c.getFirstName(), c.getLastName());
        }
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found");
    }

    private boolean usernameExists(String username) {
        return adminRepo.findByUsername(username).isPresent()
                || employeeRepo.findByUsername(username).isPresent()
                || rescueRepo.findByUsername(username).isPresent()
                || customerRepo.findByUsername(username).isPresent();
    }

    private TokenPair issueTokenPair(UserInfo user, String familyId) {
        String accessToken = jwtService.generateAccessToken(user.username(), user.role(), user.id());
        String rawRefresh = generateOpaqueToken();

        RefreshToken entity = new RefreshToken();
        entity.setTokenHash(sha256(rawRefresh));
        entity.setUsername(user.username());
        entity.setRole(user.role());
        entity.setFamilyId(familyId);
        entity.setExpiresAt(Instant.now().plusMillis(refreshExpirationMs));
        refreshTokenRepo.save(entity);

        AuthResponse response = new AuthResponse(accessToken, jwtService.getAccessExpirationMs(), user);
        return new TokenPair(response, rawRefresh);
    }

    private String generateOpaqueToken() {
        byte[] bytes = new byte[48];
        secureRandom.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String sha256(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashed = digest.digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hashed);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }
}
