package com.example.qrorder.digest.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/** hour: the hotel's local hour (0 to 23) from which yesterday's summary is sent. */
@ConfigurationProperties(prefix = "app.daily-summary")
public record DailySummaryProperties(@DefaultValue("9") int hour) {

    public DailySummaryProperties {
        if (hour < 0 || hour > 23) {
            throw new IllegalArgumentException("app.daily-summary.hour must be between 0 and 23");
        }
    }
}