package com.example.qrorder.billing.service;

import com.example.qrorder.billing.dto.BillResponse;
import com.example.qrorder.billing.dto.PrintableBill;
import com.example.qrorder.billing.model.BillLine;
import com.example.qrorder.billing.model.BillLineType;
import com.example.qrorder.billing.model.DiscountType;
import com.example.qrorder.billing.model.PaymentStatus;
import com.example.qrorder.billing.repository.PaymentRepository;
import com.example.qrorder.common.error.DomainException;
import com.example.qrorder.tenancy.context.TenantContext;
import com.example.qrorder.tenancy.dto.BillingHeader;
import com.example.qrorder.tenancy.model.Hotel;
import com.example.qrorder.tenancy.service.HotelBillingProfileService;
import com.example.qrorder.tenancy.service.HotelLookupService;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.Clock;
import java.util.List;

@Service
public class BillPrintService {

    private final BillService bills;
    private final PaymentRepository payments;
    private final HotelLookupService hotels;
    private final HotelBillingProfileService profiles;
    private final Clock clock;

    public BillPrintService(BillService bills, PaymentRepository payments, HotelLookupService hotels,
                            HotelBillingProfileService profiles, Clock clock){
        this.bills = bills;
        this.payments = payments;
        this.hotels = hotels;
        this.profiles = profiles;
        this.clock = clock;
    }

    public PrintableBill forStaff(TenantContext tenant, String sessionId){
        BillResponse bill = bills.forStaff(tenant, sessionId);
        Hotel hotel = hotels.findHotel(tenant.hotelId()).orElseThrow(() -> DomainException.notFound("Hotel"));
        BillingHeader header = profiles.header(tenant.hotelId());

        PrintableBill.Restaurant restaurant = new PrintableBill.Restaurant(
                hotel.getName(), header.legalName(), header.address() != null ? header.address() : hotel.getAddress(),
                header.phone(), header.gstin(), header.state());

        List<PrintableBill.Line> lines = bill.lines().stream()
                .filter(line -> line.type() == BillLineType.ITEM)
                .map(BillPrintService::line)
                .toList();

        List<PrintableBill.Charge> discounts = bill.discounts().stream()
                .map(d -> new PrintableBill.Charge(discountLabel(d.type(), d.value()), d.amountMinor()))
                .toList();

        List<PrintableBill.Paid> paid = payments.findByDiningSessionIdOrderByReceivedAtAscIdAsc(sessionId).stream()
                .filter(p -> p.getHotelId().equals(tenant.hotelId()) && p.getStatus() == PaymentStatus.RECORDED)
                .map(p -> new PrintableBill.Paid(p.getMethod(), p.getAmountMinor(), p.getReceivedAt(), p.getReference()))
                .toList();

        return new PrintableBill(bill.billNumber(), clock.instant(), restaurant, bill.tableNumber(),
                bill.currency(), lines, bill.subtotalMinor(), discounts, bill.discountMinor(),
                bill.serviceChargeBps(), bill.serviceChargeMinor(),
                bill.taxName(), bill.taxRateBps(), bill.taxInclusive(), bill.taxMinor(),
                bill.platformFeeMinor(), bill.totalMinor(),
                paid, bill.paidMinor(), bill.balanceMinor(),
                bill.balanceMinor() == 0 && bill.paidMinor() > 0, bill.complete());

    }

    private static PrintableBill.Line line(BillLine l) {
        return new PrintableBill.Line(l.itemName(), l.variantName(), l.options() == null ? List.of() : l.options(),
                l.quantity(), l.unitPriceMinor(), l.lineTotalMinor());
    }

    static String discountLabel(DiscountType type, long value){
        if (type == DiscountType.PERCENT){
            return "Discount (" + BigDecimal.valueOf(value, 2).stripTrailingZeros().toPlainString() + "%)";
        }
        return "Discount";
    }
}
    
    