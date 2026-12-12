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
    
    @Test
    void multipleEligibleOrdersAddOneFeeAndKeepItUntilAllAreCancelled() {
        Order first = order();
        Order second = order();

        ReflectionTestUtils.setField(first, "status", OrderStatus.DELIVERED);
        ReflectionTestUtils.setField(second, "status", OrderStatus.DELIVERED);

        BillCalculator.Computed bothActive = BillCalculator.compute(List.of(first, second));

        assertThat(bothActive.platformFeeMinor()).isEqualTo(118L);
        assertThat(bothActive.lines().stream()
                .filter(line -> line.type() == BillLineType.PLATFORM_FEE))
                .hasSize(1);

        ReflectionTestUtils.setField(first, "status", OrderStatus.CANCELLED);
        BillCalculator.Computed oneActive = BillCalculator.compute(List.of(first, second));
        assertThat(oneActive.platformFeeMinor()).isEqualTo(118L);

        ReflectionTestUtils.setField(second, "status", OrderStatus.CANCELLED);
        BillCalculator.Computed allCancelled = BillCalculator.compute(List.of(first, second));
        assertThat(allCancelled.platformFeeMinor()).isZero();
    }
    
    @Test
    void aLegacyOrderWithoutFeeSnapshotDoesNotHideTheBillFee() {
        Order legacy = new Order(
                "hotel", "session", "table", "T1", "legacy-customer", "Guest 1", "INR",
                List.of(new OrderLine("legacy-item", "Soup", Diet.VEG, null, null, List.of(),
                        15000L, 1, 15000L, null)),
                15000L, Instant.EPOCH);
        ReflectionTestUtils.setField(legacy, "status", OrderStatus.DELIVERED);

        Order newOrder = order();
        ReflectionTestUtils.setField(newOrder, "status", OrderStatus.ACCEPTED);

        BillCalculator.Computed bill = BillCalculator.compute(List.of(legacy, newOrder));

        assertThat(bill.subtotalMinor()).isEqualTo(15000L);
        assertThat(bill.platformFeeMinor()).isEqualTo(118L);
        assertThat(bill.lines().stream()
                .filter(line -> line.type() == BillLineType.PLATFORM_FEE))
                .hasSize(1);
    }

    private static Order order() {
        return new Order("hotel", "session", "table", "T1", "customer", "Guest 1", "INR",
                List.of(new OrderLine("item", "Soup", Diet.VEG, null, null, List.of(), 15000L, 1,
                        15000L, null)), 15000L, "key", "hash", Instant.EPOCH, PaymentSource.DIRECT, 118L);
    }
}
