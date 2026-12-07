package com.plateful.dto.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class RegisterRequest {

    @NotBlank(message = "Name is required")
    @Size(max = 120)
    private String name;

    @NotBlank(message = "Email is required")
    @Email(message = "Invalid email format")
    private String email;

    @NotBlank(message = "Password is required")
    @Size(min = 8, max = 100, message = "Password must be 8-100 characters")
    private String password;

    @Size(max = 20)
    private String phone;

    /** "CUSTOMER" or "VENDOR" — admin accounts are seeded */
    @NotBlank(message = "Role is required")
    private String role;

    // Vendor-specific fields (required when role=VENDOR)
    @Size(max = 200)
    private String restaurantName;

    @Size(max = 1000)
    private String address;
    private Double latitude;
    private Double longitude;

    /** RESTAURANT (default), SUPERMARKET, or STORE */
    private String vendorType;
}
