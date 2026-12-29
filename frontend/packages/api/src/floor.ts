import type { ApiClient } from "./client";
import type { CustomerBill, PaymentMethod } from "./customer-billing";
import type { PaymentSource } from "./order-flow";

export type TableState = "FREE" | "OCCUPIED" | "BILL_REQUESTED";
export type DiscountType = "PERCENT" | "FLAT";
export type PaymentStatus = "RECORDED" | "VOIDED";

export interface FloorTable {
    tableId: string;
    number: string;
    capacity: string | null;
    section: string | null;
    state: TableState;
    sessionId: string | null;
    sessionOpenedAt: string | null;
}

export type StaffBill = CustomerBill;

export interface PaymentRecord {
    id: string;
    method: PaymentMethod;
    amountMinor: number;
    status: PaymentStatus;
    reference: string | null;
    note: string | null;
    payerLabel: string | null;
    receivedByUserId: string | null;
    receivedAt: string;
    voidedAt: string | null;
    voidReason: string | null;
    paymentSource: PaymentSource | null;
}

/** A payment and where the bill stands afterwards. */
export interface PaymentReceipt {
    payment: PaymentRecord;
    currency: string;
    totalMinor: number;
    paidMinor: number;
    balanceMinor: number;
    overpaidMinor: number;
}

export interface RecordPaymentInput {
    method: PaymentMethod;
    amountMinor: number;
    reference?: string;
    note?: string;
    payerLabel?: string;
}

/** value: basis points for PERCENT (1000 = 10%), paise for FLAT. A reason is always required. */
export interface AddDiscountInput {
    type: DiscountType;
    value: number;
    reason: string;
}

export interface PrintableLine{
    name: string;
    variant: string | null;
    options: string[] | null;
    quantity: number;
    unitPriceMinor: number;
    lineTotalMinor: number;
}

export interface PrintableCharge{
    label: string;
    amountMinor: number;
}

export interface PrintablePaid {
    method: PaymentMethod;
    amountMinor: number;
    at: string;
    reference: string | null;
}

export interface PrintableRestaurant {
    name: string;
    legalName: string | null;
    address: string | null;
    phone: string | null;
    gstin: string | null;
    state: string | null;
}

export interface PrintableBill {
    billNumber: string | null;
    generatedAt: string;
    restaurant: PrintableRestaurant;
    tableNumber: string;
    currency: string;
    lines: PrintableLine[];
    subtotalMinor: number;
    discounts: PrintableCharge[];
    discountMinor: number;
    serviceChargeBps: number;
    serviceChargeMinor: number;
    taxName: string | null;
    taxRateBps: number;
    taxInclusive: boolean;
    taxMinor: number;
    platformFeeMinor: number;
    totalMinor: number;
    payments: PrintablePaid[];
    paidMinor: number;
    balanceMinor: number;
    paid: boolean;
    complete: boolean;
}


export const floorApi = (api: ApiClient) => {
    const hotel = (hotelId: string) => `/api/v1/hotels/${encodeURIComponent(hotelId)}`;
    const session = (hotelId: string, sessionId: string) => `${hotel(hotelId)}/sessions/${encodeURIComponent(sessionId)}`;

    return {
        floor: (hotelId: string) => api.get<FloorTable[]>(`${hotel(hotelId)}/floor`),
        bill: (hotelId: string, sessionId: string) => api.get<StaffBill>(`${session(hotelId, sessionId)}/bill`),
        printable: (hotelId: string, sessionId: string) => api.get<PrintableBill>(`${session(hotelId, sessionId)}/bill/print`),
        payments: (hotelId: string, sessionId: string) => api.get<PaymentRecord[]>(`${session(hotelId, sessionId)}/payments`),

        recordPayment: (hotelId: string, sessionId: string, input: RecordPaymentInput, idempotencyKey: string) => api.post<PaymentReceipt>(`${session(hotelId, sessionId)}/payments`, { body: input, idempotencyKey }),
        addDiscount: (hotelId: string, sessionId: string, input: AddDiscountInput) => api.post<StaffBill>(`${session(hotelId, sessionId)}/bill/discounts`, { body: input }),
        removeDiscount: (hotelId: string, sessionId: string, discountId: string) => api.delete<StaffBill>(`${session(hotelId, sessionId)}/bill/discounts/${encodeURIComponent(discountId)}`),
    };
};

export type FloorApi = ReturnType<typeof floorApi>;