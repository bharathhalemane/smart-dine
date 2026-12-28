import type { ApiClient } from "./client";
import type { OrderLineView, OrderStatus } from "./order-flow";

/** "mine" is my tables plus tables nobody is responsible for; "all" is everything. */
export type WaiterScope = "mine" | "all";

/** One order that is ready to be carried out to a table. */
export interface WaiterTask {
    orderId: string;
    tableId: string;
    tableNumber: string;
    customerLabel: string;
    lines: OrderLineView[];
    readyAt: string;
    waitingSeconds: number;
    waiterUserId: string | null;
    waiterName: string | null;
    mine: boolean;
    unassigned: boolean;
    pickedUpByUserId: string | null;
    pickedUpByName: string | null;
    pickedUpAt: string | null;
    carriedByMe: boolean;
}

export interface WaiterOrderAction {
    orderId: string;
    status: OrderStatus;
    tableNumber: string;
    customerLabel: string;
    pickedUpByUserId: string | null;
    pickedUpByName: string | null;
    pickedUpAt: string | null;
}

/** A table and who is responsible for it. The waiter fields are null while the table is free. */
export interface WaiterAssignment {
    tableId: string;
    tableNumber: string;
    section: string | null;
    waiterUserId: string | null;
    waiterName: string | null;
    assignedAt: string | null;
}

/** A table with guests, and whether it can be cleared right now. blockedReason says why not. */
export interface ClearableTable {
    tableId: string;
    tableNumber: string;
    section: string | null;
    sessionId: string;
    sessionStatus: "OPEN" | "BILL_REQUESTED" | "CLOSED";
    openedAt: string;
    ordersInProgress: number;
    readyToClear: boolean;
    blockedReason: string | null;
    waiterUserId: string | null;
    waiterName: string | null;
    mine: boolean;
    unassigned: boolean;
}

export const waiterApi = (api: ApiClient) => {
    const hotel = (hotelId: string) => `/api/v1/hotels/${encodeURIComponent(hotelId)}`;
    const order = (hotelId: string, orderId: string) => `${hotel(hotelId)}/waiter/orders/${encodeURIComponent(orderId)}`;
    const table = (hotelId: string, tableId: string) => `${hotel(hotelId)}/tables/${encodeURIComponent(tableId)}`;

    return {
        tasks: (hotelId: string, scope: WaiterScope) =>
            api.get<WaiterTask[]>(`${hotel(hotelId)}/waiter/tasks`, { query: { scope } }),
        pickup: (hotelId: string, orderId: string) => api.post<WaiterOrderAction>(`${order(hotelId, orderId)}/pickup`),
        /** Puts an order back for someone else to carry. */
        drop: (hotelId: string, orderId: string) => api.post<void>(`${order(hotelId, orderId)}/drop`),
        deliver: (hotelId: string, orderId: string) => api.post<WaiterOrderAction>(`${order(hotelId, orderId)}/deliver`),

        assignments: (hotelId: string) => api.get<WaiterAssignment[]>(`${hotel(hotelId)}/waiter-assignments`),
        claim: (hotelId: string, tableId: string) =>
            api.post<WaiterAssignment>(`${table(hotelId, tableId)}/waiter/claim`),
        release: (hotelId: string, tableId: string) => api.post<void>(`${table(hotelId, tableId)}/waiter/release`),

        toClear: (hotelId: string, scope: WaiterScope) =>
            api.get<ClearableTable[]>(`${hotel(hotelId)}/waiter/tables/to-clear`, { query: { scope } }),
        /** force only works for a manager: it clears a table that still has orders in progress. */
        clear: (hotelId: string, tableId: string, force = false) =>
            api.post<unknown>(`${hotel(hotelId)}/waiter/tables/${encodeURIComponent(tableId)}/clear`, {
                query: { force },
            }),
    };
};

export type WaiterApi = ReturnType<typeof waiterApi>;
