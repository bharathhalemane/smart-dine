import type {ApiClient} from "./client";
import type {HotelRole} from "./hotels";

export interface StaffMember{
    userId: string;
    name: string;
    email: string;
    roles: HotelRole[];
    joinedAt: string;
}

export type InvitationStatus = "PENDING" | "ACCEPTED" | "REVOKED";

export interface Invitation {
    id: string;
    email: string;
    roles: HotelRole[];
    status: InvitationStatus;
    expiresAt: string;
    createdAt: string;    
}

export interface InvitationPreview {
    hotelName: string;
    email: string;
    roles: HotelRole[];
    accountExists: boolean;
    expiresAt: string;
}

export interface InvitationAccepted {
    hotelId: string;
    hotelName: string;
    roles: HotelRole[];
}

export interface PermissionSettings{
    waitersMayClearTables: boolean;
    cashiersMayAdjustBills: boolean;
}

export const staffApi = (api: ApiClient) => {
    const base = (hotelId: string) => `/api/v1/hotels/${hotelId}`;
    return {
        list: (hotelId: string) => api.get<StaffMember[]>(`${base(hotelId)}/staff`),
        changeRoles: (hotelId: string, userId: string, roles: HotelRole[]) => api.patch<StaffMember>(`${base(hotelId)}/staff/${userId}`, { body: { roles } }),
        remove: (hotelId: string, userId: string) => api.delete<void>(`${base(hotelId)}/staff/${userId}`),
        invite: (hotelId: string, email: string, roles: HotelRole[]) => api.post<Invitation>(`${base(hotelId)}/invitations`, { body: { email, roles } }),
        pending: (hotelId: string) => api.get<Invitation[]>(`${base(hotelId)}/invitations`),

        preview: (token: string) => api.post<InvitationPreview>("/api/v1/invitations/preview", { body: { token } }),
        accept: (token: string) => api.post<InvitationAccepted>("/api/v1/invitations/accept", { body: { token } }),
        acceptNew: (token: string, name: string, password: string) => api.post<InvitationAccepted>("/api/v1/invitations/accept-new", { body: { token, name, password } }),
        permissionSettings: (hotelId: string) => api.get<PermissionSettings>(`${base(hotelId)}/staff-permissions`),
        updatePermissionSettings: (hotelId: string, change: Partial<PermissionSettings>) => api.patch<PermissionSettings>(`${base(hotelId)}/staff-permissions`, { body: change }),
    };
}

export type StaffApi = ReturnType<typeof staffApi>;