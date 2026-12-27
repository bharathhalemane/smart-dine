package com.example.qrorder.earnings.service;

import com.example.qrorder.common.error.DomainException;
import com.example.qrorder.common.error.ErrorCode;
import com.example.qrorder.earnings.dto.EarningsSummary;
import com.example.qrorder.earnings.model.EarningsEntry;
import com.example.qrorder.ordering.model.Order;
import com.example.qrorder.tenancy.context.TenantContext;
import com.example.qrorder.tenancy.model.Hotel;
import com.example.qrorder.tenancy.model.Permission;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;

import java.util.Date;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;



@Service
public class EarningsStatementExportService {

    private static final int MAX_DAYS = 93;

    private final MongoTemplate mongo;
    private final EarningsReportService reports;
    private final Clock clock;

    public EarningsStatementExportService(
            MongoTemplate mongo,
            EarningsReportService reports,
            Clock clock    ){
        this.mongo = mongo;
        this.reports = reports;
        this.clock = clock;
    }

    public String csv(TenantContext tenant, LocalDate from, LocalDate to){
        tenant.require(Permission.MANAGE_HOTEL);

        Hotel hotel = mongo.findById(tenant.hotelId(), Hotel.class);
        if(hotel == null){
            throw DomainException.notFound("Hotel");
        }

        ZoneId zone = ZoneId.of(hotel.getTimezone());
        LocalDate end = to != null
                ? to
                : LocalDate.now(clock.withZone(zone));
        LocalDate start = from != null
                ? from
                : end.minusDays(6);

        if(start.isAfter(end)){
            throw new DomainException(ErrorCode.VALIDATION_FAILED,  "from must not be after to");
        }
        if(ChronoUnit.DAYS.between(start, end) + 1 > MAX_DAYS){
            throw new DomainException(ErrorCode.VALIDATION_FAILED, "Choose at most " + MAX_DAYS + " days");
        }

        Instant startInstant = start.atStartOfDay(zone).toInstant();
        Instant endInstant = end.plusDays(1).atStartOfDay(zone).toInstant();

        EarningsSummary summary = reports.summary(tenant, start, end);

        List<Order> orders = mongo.find(
                Query.query(Criteria.where("hotelId").is(tenant.hotelId())
                        .and("createdAt")
                        .gte(Date.from(startInstant))
                        .lt(Date.from(endInstant)))
                        .with(Sort.by(
                                Sort.Order.asc("createdAt"),
                                Sort.Order.asc("id"))),
                Order.class);

        List<EarningsEntry> entries = mongo.find(
                Query.query(Criteria.where("hotelId").is(tenant.hotelId())
                        .and("occurredAt")
                        .gte(Date.from(startInstant))
                        .lt(Date.from(endInstant)))
                        .with(Sort.by(
                                Sort.Order.asc("occurredAt"),
                                Sort.Order.asc("id"))),
                EarningsEntry.class        );

        StringBuilder csv = new StringBuilder("\uFEFF");

        row(csv, "Restaurant statement", hotel.getName());
        row(csv, "Period start", start);
        row(csv, "Period end", end);
        row(csv, "Currency", summary.currency());
        row(csv, "Current balance minor", summary.balanceMinor());

        EarningsSummary.Totals totals = summary.totals();
        row(csv, "Payments", totals.payments());
        row(csv, "Collected minor", totals.collectedMinor());
        row(csv, "Refunded minor", totals.refundedMinor());
        row(csv, "Gateway fees minor", totals.feeMinor());
        row(csv, "Platform fees minor", totals.platformFeeMinor());
        row(csv, "Order tax held minor", totals.orderTaxHeldMinor());
        row(csv, "Payouts minor", totals.payoutsMinor());
        row(csv, "net earned minor", totals.netEarnedMinor());

        row(csv);
        row(csv, "Orders");
        row(csv,
                "Created at",
                "Order ID",
                "Table",
                "Customer",
                "Payment source",
                "Status",
                "Currency",
                "Subtotal minor",
                "Platform fee minor");

        for(Order order : orders){
            row(csv,
                    order.getCreatedAt(),
                    order.getId(),
                    order.getTableNumber(),
                    order.getCustomerLabel(),
                    order.getPaymentSource(),
                    order.getStatus(),
                    order.getCurrency(),
                    order.getSubtotalMinor(),
                    order.getPlatformFeeMinor());
        }

        row(csv);
        row(csv, "Ledger movements");
        row(csv,
                "Occurred at",
                "Type",
                "Payment ID",
                "Provider payment ID",
                "Payout ID",
                "Bill ID",
                "Dining session ID",
                "Currency",
                "Gross minor",
                "Gateway fee minor",
                "Platform fee minor",
                "Order tax held minor",
                "Commission minor",
                "Route fee minor",
                "Route tax minor",
                "Net minor",
                "Reason");

        for (EarningsEntry entry: entries){
            row(csv,
                    entry.getOccurredAt(),
                    entry.getType(),
                    entry.getPaymentId(),
                    entry.getProviderPaymentId(),
                    entry.getPayoutId(),
                    entry.getBillId(),
                    entry.getDiningSessionId(),
                    entry.getCurrency(),
                    entry.getGrossMinor(),
                    entry.getFeeMinor(),
                    entry.getPlatformFeeMinor(),
                    entry.getOrderTaxHeldMinor(),
                    entry.getCommissionMinor(),
                    entry.getRouteFeeMinor(),
                    entry.getRouteTaxMinor(),
                    entry.getNetMinor(),
                    entry.getReason());
        }

        return csv.toString();
    }


    private static void row(StringBuilder csv, Object... values) {
        for(int i = 0; i < values.length; i++){
            if(i>0){
                csv.append(',');
            }
            csv.append(cell(values[i]));
        }
        csv.append("\r\n");
    }

    private static String cell(Object value) {
        if(value == null){
            return "";
        }

        String text = String.valueOf(value);
        if(value instanceof String && !text.isEmpty() && "=+-@\t\r".indexOf(text.charAt(0)) >= 0){
            text = "'" + text;
        }

        return "\"" + text.replace("\"", "\"\"") + "\"";
    }
}
    
    