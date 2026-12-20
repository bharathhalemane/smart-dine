package com.example.qrorder.billing.service;

import com.example.qrorder.billing.dto.BillResponse;
import com.example.qrorder.billing.dto.CustomerPaymentOptions;
import com.example.qrorder.billing.model.PaymentMethod;
import com.example.qrorder.billing.model.PaymentSettings;
import com.example.qrorder.dining.service.CustomerContext;
import org.springframework.stereotype.Service;

import java.util.List;

/** What a diner is offered at payment time. Built from the table's bill and the hotel's payment settings. */
@Service
public class PaymentOptionsService {

    private final BillService bills;
    private final PaymentSettingsService settings;
    private final RoutePaymentEligibilityService routeEligibility;

    public PaymentOptionsService(BillService bills, PaymentSettingsService settings, RoutePaymentEligibilityService routeEligibility) {
        this.bills = bills;
        this.settings = settings;
        this.routeEligibility = routeEligibility;
    }

    public CustomerPaymentOptions forCustomer(CustomerContext customer) {
        BillResponse bill = bills.forCustomer(customer);
        PaymentSettings s = settings.effective(customer.hotelId());

        boolean upi = s.accepts(PaymentMethod.UPI);
        boolean onlineAvailable = routeEligibility.isActive(customer.hotelId());

        List<PaymentMethod> methods = new java.util.ArrayList<>(s.getEnabledMethods());
        if(!onlineAvailable){
            methods.remove(PaymentMethod.ONLINE);
        }

        long due = bill.balanceMinor(); // what is still owed after payments
        String link = upi
                ? UpiLinks.build(s.getUpiId(), s.getPayeeName(), bill.currency(), due, "Table " + bill.tableNumber())
                : null;

        return new CustomerPaymentOptions(
                List.copyOf(methods),
                upi ? s.getUpiId() : null,
                upi ? s.getPayeeName() : null,
                link,
                s.isPartialPaymentsAllowed(),
                bill.currency(),
                due,
                bill.complete(),
                s.getPaymentTiming());
    }
}