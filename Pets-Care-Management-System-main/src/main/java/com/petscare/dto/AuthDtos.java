package com.petscare.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    private AuthDtos() {}

    public record LoginRequest(
            @NotBlank(message = "Username is required")
            @Size(max = 100)
            String username,

            @NotBlank(message = "Password is required")
            @Size(max = 128)
            String password
    ) {}

    public record RegisterRequest(
            @NotBlank(message = "First name is required")
            @Size(max = 100)
            String firstName,

            @NotBlank(message = "Last name is required")
            @Size(max = 100)
            String lastName,

            @NotBlank(message = "Username is required")
            @Size(min = 3, max = 100)
            String username,

            @NotBlank(message = "Password is required")
            @Size(min = 6, max = 128)
            String password,

            @Size(max = 30)
            String phone,

            @Email(message = "Invalid email format")
            @Size(max = 150)
            String email,

            @Size(max = 20)
            String gender
    ) {}

    public record UserInfo(
            Integer id,
            String username,
            String role,
            String firstName,
            String lastName
    ) {}

    public record AuthResponse(
            String accessToken,
            long expiresInMs,
            UserInfo user
    ) {}
}
