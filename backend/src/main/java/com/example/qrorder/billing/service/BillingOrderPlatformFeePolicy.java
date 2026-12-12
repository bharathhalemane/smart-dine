package com.example.qrorder.billing.service;

import com.example.qrorder.ordering.service.OrderPlatformFeePolicy;
import org.springframework.stereotype.Component;

@Component
public class BillingOrderPlatformFeePolicy implements OrderPlatformFeePolicy {

    private final BillingSettingsService settings;

    public BillingOrderPlatformFeePolicy(BillingSettingsService settings) {
        this.settings = settings;
    }

    @Override
    public long platformFeeMinor(String hotelId) {
        return settings.platformFeeMinor(hotelId);
    }
}
