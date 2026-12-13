package com.example.qrorder.digest;

import static org.assertj.core.api.Assertions.assertThat;

import com.example.qrorder.digest.service.DailySummaryComposer;
import com.example.qrorder.earnings.dto.EarningsSummary;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;

class DailySummaryComposerTest {

    private final DailySummaryComposer composer = new DailySummaryComposer();
    private final LocalDate day = LocalDate.of(2026, 11, 11);

    private EarningsSummary summary(long payments, long collected, long refunded, long payouts) {
        EarningsSummary.Totals totals = new EarningsSummary.Totals(payments, collected, refunded, 236, 0, 0, 200, payouts, 9_564);
        return new EarningsSummary("h", "INR", "Asia/Kolkata", day, day, totals, 123_456, 0, List.of());
    }

    @Test
    void theEmailShowsEveryFigureWithTwoDecimalsAndTheDate() {
        DailySummaryComposer.Email mail = composer.compose("Olivia", "Spice Garden", summary(3, 1_234_567, 5_000, 9_564), 0);

        assertThat(mail.subject()).isEqualTo("Spice Garden - online payments for 11 Nov 2026");
        assertThat(mail.body()).contains("Hi Olivia,").contains("Online payments received: 3")
                .contains("INR 12,345.67").contains("INR 50.00").contains("INR 2.36").contains("INR 2.00")
                .contains("INR 95.64").contains("INR 1,234.56").doesNotContain("not sent yet");
    }

    @Test
    void waitingPayoutsAreMentionedOnlyWhenThereAreSome() {
        assertThat(composer.compose("O", "H", summary(1, 10_000, 0, 0), 1).body())
                .contains("1 payout to your account is not sent yet");
        assertThat(composer.compose("O", "H", summary(1, 10_000, 0, 0), 2).body())
                .contains("2 payouts to your account are not sent yet");
    }

    @Test
    void aDayWithNothingInItHasNoActivity() {
        assertThat(composer.hasActivity(summary(0, 0, 0, 0))).isFalse();
        assertThat(composer.hasActivity(summary(1, 100, 0, 0))).isTrue();
        assertThat(composer.hasActivity(summary(0, 0, 100, 0))).isTrue();  // a refund
        assertThat(composer.hasActivity(summary(0, 0, 0, 100))).isTrue();  // a payout
    }
}