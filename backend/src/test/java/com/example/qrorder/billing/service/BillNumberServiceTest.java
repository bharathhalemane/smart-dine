package com.example.qrorder.billing.service;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class BillNumberServiceTest {

    @Test
    void numbersAreMonthThenFourDigits() {
        assertThat(BillNumberService.format("2612", 1)).isEqualTo("2612-0001");
        assertThat(BillNumberService.format("2612", 42)).isEqualTo("2612-0042");
    }

    @Test
    void numbersKeepGrowingPastFourDigits() {
        assertThat(BillNumberService.format("2701", 10000)).isEqualTo("2701-10000");
    }
}