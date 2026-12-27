package com.example.qrorder.tenancy.dto;

public record BillingHeader(String legalName, String gstin, String address, String state, String phone) {

    public static BillingHeader empty(){
        return new BillingHeader(null, null, null, null, null);
    }
}
    
    