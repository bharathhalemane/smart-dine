package com.example.qrorder.ordering.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.example.qrorder.common.model.PaymentSource;
import com.example.qrorder.ordering.dto.CartLine;
import java.util.List;
import org.junit.jupiter.api.Test;

class OrderRequestHashTest {

    private static CartLine line(String item, String variant, List<String> options, int qty, String note) {
        return new CartLine(item, variant, options, qty, note);
    }

    private static String hash(List<CartLine> cart) {
        return OrderRequestHash.of(cart, PaymentSource.DIRECT);
    }

    private static final CartLine PIZZA = line("pizza", "half", List.of("cheese", "jalapeno"), 1, "extra crispy");

    @Test
    void theSameCartAlwaysHashesTheSame() {
        assertThat(hash(List.of(PIZZA))).isEqualTo(hash(List.of(PIZZA)));
    }

    @Test
    void addOnOrderAndNoteWhitespaceDoNotMatter() {
        CartLine same = line("pizza", "half", List.of("jalapeno", "cheese"), 1, "  extra   crispy ");
        assertThat(hash(List.of(same))).isEqualTo(hash(List.of(PIZZA)));
    }

    @Test
    void anyRealChangeChangesTheHash() {
        String base = hash(List.of(PIZZA));
        assertThat(hash(List.of(line("pizza", "full", List.of("cheese", "jalapeno"), 1, "extra crispy"))))
                .isNotEqualTo(base);
        assertThat(hash(List.of(line("pizza", "half", List.of("cheese"), 1, "extra crispy"))))
                .isNotEqualTo(base);
        assertThat(hash(List.of(line("pizza", "half", List.of("cheese", "jalapeno"), 2, "extra crispy"))))
                .isNotEqualTo(base);
        assertThat(hash(List.of(line("pizza", "half", List.of("cheese", "jalapeno"), 1, null))))
                .isNotEqualTo(base);
        assertThat(hash(List.of(line("soup", "half", List.of("cheese", "jalapeno"), 1, "extra crispy"))))
                .isNotEqualTo(base);
    }

    @Test
    void paymentSourceChangesTheHash() {
        assertThat(OrderRequestHash.of(List.of(PIZZA), PaymentSource.DIRECT))
                .isNotEqualTo(OrderRequestHash.of(List.of(PIZZA), PaymentSource.PLATFORM_PAID));
    }

    @Test
    void lineOrderAndExtraLinesMatter() {
        CartLine soup = line("soup", null, null, 1, null);
        assertThat(hash(List.of(PIZZA, soup))).isNotEqualTo(hash(List.of(soup, PIZZA)));
        assertThat(hash(List.of(PIZZA, soup))).isNotEqualTo(hash(List.of(PIZZA)));
    }

    @Test
    void valuesCannotBeCraftedToBlurFieldBoundaries() {
        CartLine a = line("ab", "c", null, 1, null);
        CartLine b = line("a", "bc", null, 1, null);
        assertThat(hash(List.of(a))).isNotEqualTo(hash(List.of(b)));
    }
}
