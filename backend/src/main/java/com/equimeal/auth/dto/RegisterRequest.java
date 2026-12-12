package com.equimeal.auth.dto;

import com.equimeal.auth.security.ValidPassword;
import com.equimeal.common.enums.DonorType;
import com.equimeal.common.enums.LocaleCode;
import com.equimeal.common.enums.UserRole;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Public account registration payload. Passwords are validated without trimming or silent truncation.
 */
public record RegisterRequest(
        @NotBlank(message = "Email is required")
        @Email(message = "Please enter a valid email address")
        @Size(max = 255, message = "Email must not exceed 255 characters")
        String email,

        @NotNull(message = "Password is required")
        @ValidPassword
        String password,

        @NotBlank(message = "Full name is required")
        @Size(min = 2, max = 150, message = "Full name must be between 2 and 150 characters")
        String fullName,

        @NotNull(message = "Role is required")
        UserRole role,

        @NotNull(message = "District is required")
        Short districtId,

        @Size(max = 25, message = "Phone number must not exceed 25 characters")
        String phone,

        @Size(max = 255, message = "Address line must not exceed 255 characters")
        String addressLine,

        LocaleCode preferredLocale,

        @Valid
        DonorRegistrationDetails donorProfile,

        @Valid
        NgoRegistrationDetails ngoProfile
) {
    public RegisterRequest {
        // Trim only email before @Email validation; never trim or alter password.
        email = email == null ? null : email.trim();
    }

    public record DonorRegistrationDetails(
            @NotNull(message = "Donor type is required")
            DonorType donorType,

            @Size(max = 180, message = "Organization name must not exceed 180 characters")
            String organizationName,

            @Size(max = 80, message = "Business registration number must not exceed 80 characters")
            String businessRegNo
    ) {}

    public record NgoRegistrationDetails(
            @NotBlank(message = "NGO organization name is required")
            @Size(max = 180, message = "Organization name must not exceed 180 characters")
            String organizationName,

            @NotBlank(message = "NGO registration number is required")
            @Size(max = 80, message = "Registration number must not exceed 80 characters")
            String registrationNumber,

            @NotBlank(message = "NGO type is required")
            @Size(max = 50, message = "NGO type must not exceed 50 characters")
            String ngoType,

            @Min(value = 1, message = "Serving capacity must be at least 1")
            @Max(value = 1000000, message = "Serving capacity must not exceed 1,000,000")
            Integer capacityServings
    ) {}
}
