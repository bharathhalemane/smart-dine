package com.example.qrorder.billing.dto;

import com.example.qrorder.billing.model.PaymentMethod;

import java.time.Instant;
import java.util.List;

public record PrintableBill (
        String billNumber, Instant generatedAt, Restaurant restaurant,
        String tableNumber, String currency, List<Line> lines, long subtotalMinor,
        List<Charge> discounts, long discountMinor,
        int serviceChargeBps, long serviceChargeMinor,
        String taxName, int taxRateBps, boolean taxInclusive, long taxMinor,
        long platformFeeMinor, long totalMinor,
        List<Paid> payments, long paidMinor, long balanceMinor,
        boolean paid, boolean complete){

    public record Restaurant(String name, String legalName, String address, String phone, String gstin, String state){}
    public record Line(String name, String variant, List<String> options, int quantity, long unitPriceMinor, long lineTotalMinor){}
    public record Charge(String label, long amountMinor){}
    public record Paid(PaymentMethod method, long amountMinor, Instant at, String reference){}
}
    
    