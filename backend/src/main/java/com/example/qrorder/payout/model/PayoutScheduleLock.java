package com.example.qrorder.payout.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document("payoutScheduleLocks")
public class PayoutScheduleLock {

    @Id
    private String id;

    private String token;
    private Instant lockedUntil;

    protected PayoutScheduleLock() {}

    public String getId() { return id; }
    public String getToken() { return token; }
}
    
    