import type { ApiClient } from "./client";

export type RouteOnboardingStatus =
    | "NOT_STARTED"
    | "READY_TO_CREATE_ACCOUNT"
    | "CREATING_ACCOUNT"
    | "ACCOUNT_CREATED"
    | "CREATING_STAKEHOLDER"
    | "STAKEHOLDER_CREATED"
    | "REQUESTING_ROUTE_PRODUCT"
    | "ROUTE_REQUESTED"
    | "UPDATING_SETTLEMENT"
    | "RESUBMITTING_CLARIFICATION"
    | "UNDER_REVIEW"
    | "NEEDS_CLARIFICATION"
    | "ACTIVATED"
    | "SUSPENDED"
    | "NEEDS_MANUAL_REVIEW"
    | "MANUALLY_LINKED";

export interface RouteOnboardingRequirement{
    fieldReference: string;
    resolutionUrl: string;
    reasonCode: string;
    description: string;
    status: string;
}

export interface RouteOnboardingView{
    hotelId: string;
    linkedAccountId: string | null;
    status: RouteOnboardingStatus;
    providerActivationStatus: string | null;
    message: string | null;
    startedAt: string | null;
    updatedAt: string | null;
    requirements: RouteOnboardingRequirement[];
}

export interface RouteAddressInput {
    street1: string;
    street2: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
}

export interface StartRouteOnboardingInput {
    email: string;
    phone: string;
    legalBusinessName: string;
    businessType: string;
    category: string;
    subcategory: string;
    registeredAddress: RouteAddressInput;
    operationalAddress?: RouteAddressInput;
    businessPan?: string;
    gstin?: string;
    owner: {
        name: string;
        email: string;
        phone: string;
        pan: string;
        ownershipPercent: number;
        residentialAddress: RouteAddressInput;
        director: boolean;
        executive: boolean;
    };
    settlementAccount: {
        beneficiaryName: string;
        accountNumber: string;
        ifscCode: string;
    };
    routeTermsAccepted: boolean;
}


export const routeOnboardingApi = (api: ApiClient) => {
    const base = (hotelId: string) =>
        `/api/v1/hotels/${encodeURIComponent(hotelId)}/payout-onboarding`;

    return {
        status: (hotelId: string) =>
            api.get<RouteOnboardingView>(base(hotelId)),

        start: (hotelId: string, input: StartRouteOnboardingInput) =>
            api.post<RouteOnboardingView>(base(hotelId), { body: input }),

        resubmitClarification: (
            hotelId: string,
            input: StartRouteOnboardingInput,
        ) => api.post<RouteOnboardingView>(
            `${base(hotelId)}/clarification`,
            {body: input },
        ),
    };
};

export type RouteOnboardingApi = ReturnType<typeof routeOnboardingApi>;