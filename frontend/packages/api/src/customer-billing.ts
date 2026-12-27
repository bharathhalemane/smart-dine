import type { ApiClient } from './client';

export type PaymentMethod = "CASH" | "UPI" | "CARD" | "ONLINE";
export type PaymentTiming = "AFTER_MEAL" | "BEFORE_FOOD";
export type BillLineType = "ITEM" | "PLATFORM_FEE";
export type OnlinePaymentStatus = "CREATED" | "CAPTURED" | "FAILED" | "NEEDS_REVIEW" | "RESOLVED" | "EXPIRED";

export interface BillLine {
    orderId: string | null;
    customerLabel: string | null;
    itemName: string;
    variantName: string | null;
    options: string[] | null;
    quantity: number;
    unitPriceMinor: number;
    lineTotalMinor: number;
    note: string | null;
    type: BillLineType;
}

export interface GuestTotal {
    label: string;
    subtotalMinor: number;
}

export interface DiscountView {
    id: string | null;
    type: string;
    value: number;
    amountMinor: number;
    reason: string | null;
}

/**
 * totalMinor = subtotal - discounts + service charge + tax + platform fee.
 * The platform fee is separate from restaurant tax. complete is false while orders are still in progress,
 * so the bill may still grow.
 */
export interface CustomerBill {
    id: string;
    billNumber: string | null;
    sessionId: string;
    sessionStatus: string;
    tableNumber: string;
    currency: string;
    lines: BillLine[];
    guests: GuestTotal[];
    subtotalMinor: number;
    platformFeeMinor: number;
    discountMinor: number;
    serviceChargeMinor: number;
    taxMinor: number;
    totalMinor: number;
    paidMinor: number;
    balanceMinor: number;
    overpaidMinor: number;
    taxName: string | null;
    taxRateBps: number;
    taxInclusive: boolean;
    serviceChargeBps: number;
    discounts: DiscountView[];
    ordersBilled: number;
    ordersInProgress: number;
    complete: boolean;
    revision: number;
    updatedAt: string;
}

export interface CustomerPaymentOptions {
    methods: PaymentMethod[];
    upiId: string | null;
    payeeName: string | null;
    upiLink: string | null;
    partialPaymentsAllowed: boolean;
    currency: string;
    amountDueMinor: number;
    billComplete: boolean;
    paymentTiming: PaymentTiming;
}


/** Everything the provider's checkout needs: open it with keyId and providerOrderId. */
export interface OnlinePaymentStart {
    attemptId: string;
    provider: string;
    providerOrderId: string;
    keyId: string | null;
    amountMinor: number;
    currency: string;
    status: OnlinePaymentStatus;
}


export interface OnlinePaymentView {
    id: string;
    sessionId: string;
    tableNumber: string;
    amountMinor: number;
    currency: string;
    status: OnlinePaymentStatus;
    providerPaymentId: string | null;
    reviewReason: string | null;
    resolutionNote: string | null;
    createdAt: string;
    updatedAt: string;
}

export const customerBillingApi = (api: ApiClient) => ({
    bill: () => api.get<CustomerBill>("/api/v1/customer/bill"),
    paymentOptions: () => api.get<CustomerPaymentOptions>("/api/v1/customer/payment-options"),

    startOnline: (idempotencyKey: string, amountMinor?: number) => api.post<OnlinePaymentStart>("/api/v1/customer/payments/online", {
        body: amountMinor === undefined ? {} : {amountMinor},
        idempotencyKey,
    }),

    onlineStatus: (attemptId: string) => api.get<OnlinePaymentView>(`/api/v1/customer/payments/online/${encodeURIComponent(attemptId)}`),
});

export type CustomerBillingApi = ReturnType<typeof customerBillingApi>;

