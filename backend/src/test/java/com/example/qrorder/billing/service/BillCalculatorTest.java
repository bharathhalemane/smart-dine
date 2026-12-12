package com.example.qrorder.billing.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.example.qrorder.billing.model.BillLineType;
import com.example.qrorder.common.model.PaymentSource;
import com.example.qrorder.menu.model.Diet;
import com.example.qrorder.ordering.model.Order;
import com.example.qrorder.ordering.model.OrderLine;
import com.example.qrorder.ordering.model.OrderStatus;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

class BillCalculatorTest {

    @Test
    void payAfterAddsTheFeeOnlyOnceAnOrderIsAcceptedAndDropsItOnCancellation() {
        Order order = order();

        BillCalculator.Computed pending = BillCalculator.compute(List.of(order));
        assertThat(pending.platformFeeMinor()).isZero();
        assertThat(pending.lines()).isEmpty();

        ReflectionTestUtils.setField(order, "status", OrderStatus.ACCEPTED);
        BillCalculator.Computed accepted = BillCalculator.compute(List.of(order));
        assertThat(accepted.subtotalMinor()).isZero();
        assertThat(accepted.platformFeeMinor()).isEqualTo(118L);
        assertThat(accepted.lines()).singleElement()
                .satisfies(line -> {
                    assertThat(line.type()).isEqualTo(BillLineType.PLATFORM_FEE);
                    assertThat(line.itemName()).isEqualTo("Platform fee");
                    assertThat(line.lineTotalMinor()).isEqualTo(118L);
                });

        ReflectionTestUtils.setField(order, "status", OrderStatus.CANCELLED);
        BillCalculator.Computed cancelled = BillCalculator.compute(List.of(order));
        assertThat(cancelled.platformFeeMinor()).isZero();
        assertThat(cancelled.lines()).isEmpty();
    }

    @Test
    void payFirstIncludesTheFeeAndFoodForAnOrderWaitingForPayment() {
        Order order = order();
        order.holdForPayment();

        BillCalculator.Computed bill = BillCalculator.compute(List.of(order), true);

        assertThat(bill.subtotalMinor()).isEqualTo(15000L);
        assertThat(bill.platformFeeMinor()).isEqualTo(118L);
        assertThat(bill.lines()).extracting(line -> line.type())
                .containsExactly(BillLineType.ITEM, BillLineType.PLATFORM_FEE);
    }

    private static Order order() {
        return new Order("hotel", "session", "table", "T1", "customer", "Guest 1", "INR",
                List.of(new OrderLine("item", "Soup", Diet.VEG, null, null, List.of(), 15000L, 1,
                        15000L, null)), 15000L, "key", "hash", Instant.EPOCH, PaymentSource.DIRECT, 118L);
    }
}
