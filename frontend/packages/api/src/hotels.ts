import type { ApiClient } from "./client";

export type HotelRole = "OWNER" | "MANAGER" | "KITCHEN" | "WAITER" | "CASHIER";

export type Permission =
    | "MANAGE_HOTEL"
    | "MANAGE_STAFF"
    | "MANAGE_MENU"
    | "TOGGLE_AVAILABILITY"
    | "MANAGE_TABLES"
    | "KITCHEN_OPERATE"
    | "DELIVER_ORDERS"
    | "TAKE_PAYMENT"
    | "ADJUST_BILL"
    | "CLEAR_TABLE";

export type HotelStatus = "ACTIVE" | "SUSPENDED" | "DEACTIVATED";

export interface Hotel {
    id : string;
    slug : string;
    name: string;
    address: string | null;
    timezone: string;
    currency: string;
    status: HotelStatus;
    createdAt: string;
}

export interface MyHotel {
    hotel: Hotel;
    roles: HotelRole[];
}

export interface MyPermissions{
    roles : HotelRole[];
    permissions: Permission[];
}

export interface CreateHotelInput {
    name: string;
    address?: string;
    timezone?: string;
}


export type UpdateHotelInput = Partial<CreateHotelInput>;

export const hotelsApi = (api: ApiClient) => {
    return {
        mine: () => api.get<MyHotel[]>("/api/v1/hotels"),
        create: (input: CreateHotelInput) => api.post<Hotel>("/api/v1/hotels", { body: input }),
        get: (hotelId: string) => api.get<Hotel>(`/api/v1/hotels/${hotelId}`),
        update: (hotelId: string, input: UpdateHotelInput) => api.patch<Hotel>(`/api/v1/hotels/${hotelId}`, { body: input }),
        permissions: (hotelId: string) => api.get<MyPermissions>(`/api/v1/hotels/${hotelId}/me/permissions`),
    };
}

export type HotelsApi = ReturnType<typeof hotelsApi>;
