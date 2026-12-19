package com.example.qrorder.payout.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record StartRouteOnboardingRequest(
        @NotBlank @Email @Size(max = 132)
        String email,

        @NotBlank
        @Pattern(regexp = "^\\+?[0-9]{8,15}$")
        String phone,

        @NotBlank @Size(min = 4, max = 200)
        String legalBusinessName,

        // Use the restaurant's actual legal form; validate it against Razorpay's accepted values in the service.
        @NotBlank @Size(max = 40)
        String businessType,

        // Use Razorpay's accepted category and subcategory values; don't guess these in the service.
        @NotBlank @Size(max = 64)
        String category,

        @NotBlank @Size(max = 64)
        String subcategory,

        @NotNull @Valid
        Address registeredAddress,

        @Valid
        Address operationalAddress,

        // May be omitted for individual/proprietorship accounts where the owner's PAN is used instead.
        @Pattern(regexp = "(?i)^[A-Z]{5}[0-9]{4}[A-Z]$")
        String businessPan,

        @Pattern(regexp = "(?i)^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$")
        String gstin,

        @NotNull @Valid
        Owner owner,

        @NotNull @Valid
        SettlementAccount settlementAccount,

        @AssertTrue(message = "Accept the Razorpay Route terms before continuing")
        boolean routeTermsAccepted) {

    public record Address(
            @NotBlank @Size(max = 100) String street1,
            @Size(max = 100) String street2,
            @NotBlank @Size(min = 2, max = 100) String city,
            @NotBlank @Size(min = 2, max = 32) String state,
            @NotBlank @Pattern(regexp = "^[0-9]{6}$") String postalCode,
            @NotBlank @Pattern(regexp = "^[A-Z]{2}$") String country) {
    }

    public record Owner(
            @NotBlank @Size(max = 255) String name,
            @NotBlank @Email @Size(max = 132) String email,
            @NotBlank @Pattern(regexp = "^\\+?[0-9]{8,15}$") String phone,

            // Razorpay stakeholder PAN: the fourth character identifies an individual.
            @NotBlank @Pattern(regexp = "(?i)^[A-Z]{3}P[A-Z][0-9]{4}[A-Z]$")
            String pan,

            @NotNull
            @DecimalMin("0.01") @DecimalMax("100.00") @Digits(integer = 3, fraction = 2)
            BigDecimal ownershipPercent,

            @NotNull @Valid
            Address residentialAddress,

            boolean director,
            boolean executive) {
    }

    public record SettlementAccount(
            @NotBlank @Size(max = 255)
            String beneficiaryName,

            @NotBlank @Pattern(regexp = "^[0-9]{8,18}$")
            String accountNumber,

            @NotBlank @Pattern(regexp = "(?i)^[A-Z]{4}0[A-Z0-9]{6}$")
            String ifscCode) {
    }
}