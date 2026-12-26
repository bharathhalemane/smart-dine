import type { ApiClient } from "./client";

/** What the restaurant owner keeps on file for statements and platform-fee invoices. Owner-only on the server. */
export interface BillingProfile {
    hotelId: string;
    legalName: string | null;
    gstin: string | null;
    pan: string | null;
    billingAddress: string | null;
    state: string | null;
    contactName: string | null;
    contactEmail: string | null;
    contactPhone: string | null;
    bankName: string | null;
    bankAccountHolder: string | null;
    bankIfsc: string | null;
    /** Only the last four digits are ever stored. */
    bankAccountLast4: string | null;
    updatedAt: string | null;
}

/**
 * PATCH rules on the server: a field that is left out stays as it is, and an empty string clears it.
 */
export interface UpdateBillingProfileInput {
    legalName?: string;
    gstin?: string;
    pan?: string;
    billingAddress?: string;
    state?: string;
    contactName?: string;
    contactEmail?: string;
    contactPhone?: string;
    bankName?: string;
    bankAccountHolder?: string;
    bankIfsc?: string;
    bankAccountLast4?: string;
}

export const billingProfileApi = (api: ApiClient) => {
    const path = (hotelId: string) => `/api/v1/hotels/${encodeURIComponent(hotelId)}/billing-profile`;

    return {
        get: (hotelId: string) => api.get<BillingProfile>(path(hotelId)),
        update: (hotelId: string, input: UpdateBillingProfileInput) =>
            api.patch<BillingProfile>(path(hotelId), { body: input }),
    };
};

export type BillingProfileApi = ReturnType<typeof billingProfileApi>;
