package com.example.qrorder.earnings.service;

import java.math.BigDecimal;
import java.math.RoundingMode;

public final class EarningsMath {

    private EarningsMath(){}

    public static long bps(long amountMinor, int bps){
        if (amountMinor < 0 || bps < 0){
            throw new IllegalArgumentException("Amount and rate must not be negative");
        }
        return BigDecimal.valueOf(amountMinor).multiply(BigDecimal.valueOf(bps)).divide(BigDecimal.valueOf(10_000),0,RoundingMode.HALF_UP).longValueExact();
    }
    
    public static long allocateBillComponent(long componentMinor, long billTotalMinor, long paidBeforeMinor, long paymentAmountMinor){
      if(componentMinor < 0 || billTotalMinor <= 0 || paidBeforeMinor < 0 || paymentAmountMinor < 0) {
        throw new IllegalArgumentException("Bill component and payment amounts must not be negative");
      }
      
      long paidAfterMinor = Math.addExact(paidBeforeMinor, paymentAmountMinor);
      if(paidAfterMinor > billTotalMinor){
        throw new IllegalArgumentException("Payments cannot exceed the bill total");
      }
      
      return cumulativeShare(componentMinor, billTotalMinor, paidAfterMinor) - cumulativeShare(componentMinor, billTotalMinor, paidBeforeMinor);
    }
    
    private static long cumulativeShare(long componentMinor, long billTotalMinor, long cumulativePaidMinor){
      return BigDecimal.valueOf(componentMinor)
        .multiply(BigDecimal.valueOf(cumulativePaidMinor))
        .divide(BigDecimal.valueOf(billTotalMinor), 0, RoundingMode.HALF_UP)
        .longValueExact();
    }
    
}
    
    