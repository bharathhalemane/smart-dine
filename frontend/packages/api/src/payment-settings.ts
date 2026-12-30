import type { ApiClient } from "./client";
import type { PaymentMethod, PaymentTiming } from "./customer-billing";

/** How this restaurant takes payment. Staff with TAKE_PAYMENT can read it; only the owner can change it. */
export interface HotelPaymentSettings {
    enabledMethods: PaymentMethod[];
    upiId: string | null;
    payeeName: string | null;
    partialPaymentsAllowed: boolean;
    paymentTiming: PaymentTiming;
    updatedAt: string | null;
}

export interface UpdateHotelPaymentSettingsInput {
    enabledMethods: PaymentMethod[];
    upiId?: string;
    payeeName?: string;
    partialPaymentsAllowed: boolean;
    paymentTiming: PaymentTiming;
}

export const paymentSettingsApi = (api: ApiClient) => {
    const path = (hotelId: string) => `/api/v1/hotels/${encodeURIComponent(hotelId)}/payments/settings`;

    return {
        get: (hotelId: string) => api.get<HotelPaymentSettings>(path(hotelId)),
        update: (hotelId: string, input: UpdateHotelPaymentSettingsInput) =>
            api.put<HotelPaymentSettings>(path(hotelId), { body: input }),
    };
};

export type PaymentSettingsApi = ReturnType<typeof paymentSettingsApi>;
