package com.example.qrorder.tenancy.dto;

import com.example.qrorder.billing.provider.SecretBox;
import com.example.qrorder.tenancy.model.HotelBillingProfile;
import java.time.Instant;

public record HotelBillingProfileResponse(
        String hotelId,
        String legalName,
        String gstin,
        String pan,
        String billingAddress,
        String state,
        String contactName,
        String contactEmail,
        String contactPhone,
        String bankName,
        String bankAccountHolder,
        String bankIfsc,
        String bankAccountLast4,
        Instant updatedAt) {

    public static HotelBillingProfileResponse empty(String hotelId) {
        return new HotelBillingProfileResponse(
                hotelId, null, null, null, null, null, null, null,
                null, null, null, null, null, null);
    }

    public static HotelBillingProfileResponse from(
            HotelBillingProfile profile,
            SecretBox secrets) {

        return new HotelBillingProfileResponse(
                profile.getHotelId(),
                profile.getLegalName(),
                decryptOrNull(secrets, profile.getGstinEncrypted()),
                decryptOrNull(secrets, profile.getPanEncrypted()),
                profile.getBillingAddress(),
                profile.getState(),
                profile.getContactName(),
                profile.getContactEmail(),
                profile.getContactPhone(),
                profile.getBankName(),
                profile.getBankAccountHolder(),
                profile.getBankIfsc(),
                profile.getBankAccountLast4(),
                profile.getUpdatedAt());
    }

    private static String decryptOrNull(SecretBox secrets, String value) {
        return value == null || value.isBlank() ? null : secrets.decrypt(value);
    }
}