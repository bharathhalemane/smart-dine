package com.example.qrorder.digest.model;

public enum DailySummaryStatus {
    SENDING, // claimed by one server
    SENT,
    SKIPPED  // nothing to report, or no active owner to send to
}