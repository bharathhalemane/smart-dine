import type {ApiClient} from "./client";

export interface DiningTable {
    id: string;
    number: string;
    capacity: number;
    section: string | null;
    active: boolean;
    createdAt: string;
}

export interface CreateTableInput {
    number: string;
    capacity: number;
    section?: string;
}

export interface UpdateTableInput {
    number?: string;
    capacity?: number;
    section?: string;
    active?: boolean;
}

export interface IssuedQr {
    credentialId: string;
    tableId: string;
    token: string;
    scanUrl: string;
    qrImage: string;
    issuedAt: string;
}

export interface QrStatus{
    active: boolean;
    credentialId: string | null;
    issuedAt: string | null;
}

export const tablesApi = (api: ApiClient) => {
    const base = (hotelId : string) => `/api/v1/hotels/${hotelId}/tables`;
    return {
        list: (hotelId: string) => api.get<DiningTable[]>(base(hotelId), { query: { includeInactive: true } }),
        get: (hotelId: string, tableId: string) => api.get<DiningTable>(`${base(hotelId)}/${tableId}`),
        create: (hotelId: string, input: CreateTableInput) => api.post<DiningTable>(base(hotelId), { body: input }),
        update: (hotelId: string, tableId: string, input: UpdateTableInput) => api.patch<DiningTable>(`${base(hotelId)}/${tableId}`, { body: input }),
        deactivate: (hotelId: string, tableId: string) => api.delete<void>(`${base(hotelId)}/${tableId}`),

        qrStatus: (hotelId: string, tableId: string) => api.get<QrStatus>(`${base(hotelId)}/${tableId}/qr`),
        issueQr: (hotelId: string, tableId: string) => api.post<IssuedQr>(`${base(hotelId)}/${tableId}/qr`),
        revokeQr: (hotelId: string, tableId: string) => api.delete<void>(`${base(hotelId)}/${tableId}/qr`),

        qrSheet: (hotelId: string, tableIds: string[]) => api.post<string>(`/api/v1/hotels/${hotelId}/qr-sheet`, {
            body: { tableIds },
            asText: true,
            headers: { Accept: "text/html" },
        }),
    };
}

export type TablesApi = ReturnType<typeof tablesApi>;
