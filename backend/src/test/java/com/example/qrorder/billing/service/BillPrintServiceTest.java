package com.example.qrorder.billing.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.example.qrorder.billing.model.DiscountType;
import org.junit.jupiter.api.Test;

class BillPrintServiceTest {

    @Test
    void percentDiscountsShowThePercentage() {
        assertThat(BillPrintService.discountLabel(DiscountType.PERCENT, 1000)).isEqualTo("Discount (10%)");
        assertThat(BillPrintService.discountLabel(DiscountType.PERCENT, 250)).isEqualTo("Discount (2.5%)");
    }

    @Test
    void flatDiscountsHaveNoPercentage() {
        assertThat(BillPrintService.discountLabel(DiscountType.FLAT, 5000)).isEqualTo("Discount");
    }
}