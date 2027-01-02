package com.example.qrorder.billing.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.example.qrorder.billing.model.Bill;
import com.example.qrorder.common.model.PaymentSource;
import com.example.qrorder.menu.model.Diet;
import com.example.qrorder.ordering.model.Order;
import com.example.qrorder.ordering.model.OrderLine;
import com.example.qrorder.ordering.model.OrderStatus;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

class BillScopeTest {

    @Test
    void withPerGuestOffEveryOrderIsOnTheTableBill() {
        List<Order> all = List.of(order("a", "Guest 1"), order("b", "Guest 2"));

        assertThat(BillScope.select(all, Bill.TABLE, false)).hasSize(2);
        assertThat(BillScope.guestKeys(all, false)).containsExactly(Bill.TABLE);
    }

    @Test
    void withPerGuestOnEachGuestGetsOnlyTheirOwnOrders() {
        Order a1 = order("a", "Guest 1");
        Order b1 = order("b", "Guest 2");
        Order a2 = order("a", "Guest 1");
        List<Order> all = List.of(a1, b1, a2);

        assertThat(BillScope.select(all, "a", true)).containsExactly(a1, a2);
        assertThat(BillScope.select(all, "b", true)).containsExactly(b1);
        assertThat(BillScope.guestKeys(all, true)).containsExactly("a", "b");
    }

    @Test
    void ordersWithNoGuestGoOnTheTableBill() {
        Order staffOrder = order(null, null);
        Order blank = order(" ", null);
        Order guest = order("a", "Guest 1");
        List<Order> all = List.of(staffOrder, guest, blank);

        assertThat(BillScope.select(all, Bill.TABLE, true)).containsExactly(staffOrder, blank);
        assertThat(BillScope.select(all, "a", true)).containsExactly(guest);
        assertThat(BillScope.guestKeys(all, true)).containsExactly(Bill.TABLE, "a");
    }

    @Test
    void aGuestWhoOnlyHasCancelledOrdersGetsNoBill() {
        Order cancelled = order("a", "Guest 1");
        ReflectionTestUtils.setField(cancelled, "status", OrderStatus.CANCELLED);
        Order live = order("b", "Guest 2");

        assertThat(BillScope.guestKeys(List.of(cancelled, live), true)).containsExactly("b");
    }

    @Test
    void eachGuestBillPaysItsOwnPlatformFee() {
        Order a = order("a", "Guest 1");
        Order b = order("b", "Guest 2");
        ReflectionTestUtils.setField(a, "status", OrderStatus.ACCEPTED);
        ReflectionTestUtils.setField(b, "status", OrderStatus.ACCEPTED);
        List<Order> all = List.of(a, b);

        BillCalculator.Computed forA = BillCalculator.compute(BillScope.select(all, "a", true));
        BillCalculator.Computed forB = BillCalculator.compute(BillScope.select(all, "b", true));
        BillCalculator.Computed oneTable = BillCalculator.compute(BillScope.select(all, Bill.TABLE, false));

        assertThat(forA.platformFeeMinor()).isEqualTo(118L);
        assertThat(forB.platformFeeMinor()).isEqualTo(118L);
        assertThat(oneTable.platformFeeMinor()).isEqualTo(118L); // today: one fee for the whole table
    }

    @Test
    void theLabelComesFromTheGuestsFirstOrder() {
        assertThat(BillScope.labelFor(List.of(order("a", "Guest 2"), order("a", "Asha")))).isEqualTo("Guest 2");
        assertThat(BillScope.labelFor(List.of())).isNull();
    }

    private static Order order(String customerSessionId, String label) {
        return new Order("hotel", "session", "table", "T1", customerSessionId, label, "INR",
                List.of(new OrderLine("item", "Soup", Diet.VEG, null, null, List.of(), 15000L, 1,
                        15000L, null)), 15000L, "key", "hash", Instant.EPOCH, PaymentSource.DIRECT, 118L);
    }
}
