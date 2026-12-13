package com.example.qrorder.digest.service;

import com.example.qrorder.earnings.dto.EarningsSummary;
import java.math.BigDecimal;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import org.springframework.stereotype.Component;

/** Pure text: no database, no mail. Plain text because the app's mail sender sends plain text. */
@Component
public class DailySummaryComposer {

    public record Email(String subject, String body) {}

    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("d MMM yyyy", Locale.ENGLISH);

    /** True when there is anything worth telling the owner about for that day. */
    public boolean hasActivity(EarningsSummary summary) {
        EarningsSummary.Totals t = summary.totals();
        return t.payments() > 0 || t.refundedMinor() != 0 || t.payoutsMinor() != 0 || t.platformFeeMinor() != 0 || t.orderTaxHeldMinor() != 0;
    }

    /**
     * @param summary the one day, from the earnings report
     * @param waitingPayouts transfers to the hotel that are waiting, failed or need review
     */
    public Email compose(String ownerName, String hotelName, EarningsSummary summary, long waitingPayouts) {
        EarningsSummary.Totals t = summary.totals();
        String c = summary.currency();
        LocalDate day = summary.from();

        StringBuilder body = new StringBuilder();
        body.append("Hi ").append(ownerName).append(",\n\n");
        body.append("Here is the online payment summary for ").append(hotelName).append(" on ")
                .append(DAY.format(day)).append(".\n\n");
        body.append("Online payments received: ").append(t.payments()).append('\n');
        body.append("Collected from guests:    ").append(money(t.collectedMinor(), c)).append('\n');
        body.append("Refunded to guests:       ").append(money(t.refundedMinor(), c)).append('\n');
        body.append("Razorpay fees:            ").append(money(t.feeMinor(), c)).append('\n');
        body.append("Platform fees:            ").append(money(t.platformFeeMinor(), c)).append('\n');
        body.append("Order tax held:           ").append(money(t.orderTaxHeldMinor(), c)).append('\n');
        body.append("Legacy commission:        ").append(money(t.commissionMinor(), c)).append('\n');
        body.append("Your share for the day:   ").append(money(t.netEarnedMinor(), c)).append('\n');
        body.append("Paid out to you:          ").append(money(t.payoutsMinor(), c)).append('\n');
        body.append("Still to be paid to you:  ").append(money(summary.balanceMinor(), c)).append("\n\n");
        if (waitingPayouts > 0) {
            body.append(waitingPayouts).append(waitingPayouts == 1 ? " payout to your account is" : " payouts to your account are")
                    .append(" not sent yet (waiting, or needing attention). If this continues, contact support.\n\n");
        }
        body.append("Cash and card payments taken by your staff are not part of this summary.\n");
        return new Email(hotelName + " - online payments for " + DAY.format(day), body.toString());
    }

    static String money(long minor, String currency) {
        DecimalFormat format = new DecimalFormat("#,##0.00", DecimalFormatSymbols.getInstance(Locale.ENGLISH));
        return currency + " " + format.format(BigDecimal.valueOf(minor, 2));
    }
}