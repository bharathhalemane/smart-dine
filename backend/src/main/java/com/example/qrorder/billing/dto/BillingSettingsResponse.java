package com.example.qrorder.billing.dto;

import com.example.qrorder.billing.model.BillingSettings;
import java.time.Instant;

public record BillingSettingsResponse(String taxName, int taxRateBps, boolean taxInclusive, int serviceChargeBps,
                                      Long platformFeeOverrideMinor, long platformFeeMinor, Instant updatedAt) {

    public static BillingSettingsResponse from(BillingSettings s, long effectivePlatformFeeMinor) {
        return new BillingSettingsResponse(s.getTaxName(), s.getTaxRateBps(), s.isTaxInclusive(),
                s.getServiceChargeBps(), s.getPlatformFeeOverrideMinor(), effectivePlatformFeeMinor,
                s.getUpdatedAt());
    }
}
