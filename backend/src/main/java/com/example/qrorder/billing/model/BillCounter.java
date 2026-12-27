package com.example.qrorder.billing.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document("billCounters")
public class BillCounter {

    @Id
    private String id;

    private long seq;

    protected BillCounter() {}

    public String getId() { return id; }
    public long getSeq() { return seq; }
}
    
    