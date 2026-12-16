package com.example.qrorder.tenancy.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateHotelBillingProfileRequest(
        @Size(max = 150) String legalName,

        @Size(max = 15)
        @Pattern(regexp = "(?i)^(?:[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z])?$")
        String gstin,

        @Size(max = 10)
        @Pattern(regexp = "(?i)^(?:[A-Z]{5}[0-9]{4}[A-Z])?$")
        String pan,

        @Size(max = 300) String billingAddress,
        @Size(max = 80) String state,
        @Size(max = 120) String contactName,
        @Email @Size(max = 254) String contactEmail,
        @Size(max = 30) String contactPhone,
        @Size(max = 120) String bankName,
        @Size(max = 120) String bankAccountHolder,

        @Size(max = 11)
        @Pattern(regexp = "(?i)^(?:[A-Z]{4}0[A-Z0-9]{6})?$")
        String bankIfsc,

        @Pattern(regexp = "^(?:[0-9]{4})?$")
        String bankAccountLast4) {
}