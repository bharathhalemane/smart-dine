package com.example.qrorder.billing.config;

import jakarta.validation.constraints.Min;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties(prefix = "app.billing")
public record BillingProperties(@DefaultValue("118") @Min(0) long platformFeeDefaultMinor) {
}
