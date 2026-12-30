import type { HotelPaymentSettings, PaymentMethod, PaymentTiming, UpdateHotelPaymentSettingsInput } from "@qr/api";

/** Always shown and saved in this order. */
export const METHOD_ORDER: PaymentMethod[] = ["CASH", "UPI", "CARD", "ONLINE"];

export interface PaymentFormValues {
    methods: PaymentMethod[];
    upiId: string;
    payeeName: string;
    partialPaymentsAllowed: boolean;
    paymentTiming: PaymentTiming;
}

export type PaymentField = "methods" | "upiId" | "payeeName";
export type PaymentErrors = Partial<Record<PaymentField, string>>;

/** The same shape the server accepts: name@bank. */
const UPI_ID = /^[A-Za-z0-9._-]{2,64}@[A-Za-z][A-Za-z0-9]{1,31}$/;

export const fromSettings = (s: HotelPaymentSettings): PaymentFormValues => ({
    methods: METHOD_ORDER.filter((m) => s.enabledMethods.includes(m)),
    upiId: s.upiId ?? "",
    payeeName: s.payeeName ?? "",
    partialPaymentsAllowed: s.partialPaymentsAllowed,
    paymentTiming: s.paymentTiming,
});

export const toggleMethod = (methods: PaymentMethod[], method: PaymentMethod, on: boolean): PaymentMethod[] =>
    METHOD_ORDER.filter((m) => (m === method ? on : methods.includes(m)));

export const validate = (v: PaymentFormValues): PaymentErrors => {
    const errors: PaymentErrors = {};
    const upi = v.upiId.trim();
    if (v.methods.length === 0) errors.methods = "Choose at least one way to pay.";
    if (v.methods.includes("UPI") && !upi) errors.upiId = "Enter the UPI id guests will pay to.";
    else if (upi && !UPI_ID.test(upi)) errors.upiId = "A UPI id looks like name@bank.";
    if (v.methods.includes("UPI") && !v.payeeName.trim()) errors.payeeName = "Enter the name the UPI id is registered under.";
    return errors;
};

export const toInput = (v: PaymentFormValues): UpdateHotelPaymentSettingsInput => ({
    enabledMethods: v.methods,
    upiId: v.upiId.trim(),
    payeeName: v.payeeName.trim(),
    partialPaymentsAllowed: v.partialPaymentsAllowed,
    paymentTiming: v.paymentTiming,
});
