package com.example.qrorder.billing.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

@ConfigurationProperties(prefix = "app.payments.dev")
public record DevPaymentProperties (
    @DefaultValue("false") boolean onlineWithoutRoute
){}
    
    