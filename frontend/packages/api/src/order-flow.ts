import type { ApiClient } from "./client";
import type { Diet, MenuVariant, AddOnGroup } from "./menu";

export type PaymentSource = 'PLATFORM_PAID' | "DIRECT";
export type OrderStatus = 
| "AWAITING_PAYMENT"
| "PENDING"
| "ACCEPTED"
| "PREPARING"
| "READY"
| "DELIVERED"
| "CANCELLED";

export interface CartLine { 
    itemId: string;
    variantId?: string | null;
    optionIds: string[];
    quantity: number;
    note?: string | null;
}

export interface PublicMenu {
    hotelId: string;
    hotelName: string;
    currency: string;
    categories: {
        id: string;
        name: string;
        items: {
            id: string;
            name: string;
            description: string | null;
            priceMinor: number;
            diet: Diet | null;
            available: boolean;
            variants: MenuVariant[];
            addOnGroups: AddOnGroup[];
            imageUrl: string | null;
        }[];
    }[];
}

export type PublicMenuItem =
  PublicMenu["categories"][number]["items"][number];

export interface OrderLineView {
    itemId: string;
    itemName: string;
    variantName: string | null;
    options: { optionName: string; priceMinor: number }[];
    unitPriceMinor: number;
    quantity: number;
    lineTotalMinor: number;
    note: string | null;
    status: "ACTIVE" | "UNAVAILABLE";
    statusNote: string | null;
}

export interface CustomerOrder {
    id: string;
    status: OrderStatus;
    tableNumber: string;
    customerLabel: string;
    currency: string;
    lines: OrderLineView[];
    subtotalMinor: number;
    createdAt: string;
    paymentSource: PaymentSource;
}

export interface KitchenOrder extends Omit<CustomerOrder, "currency" | "subtotalMinor"> {
    statusSince: string;
}

export interface PricedCart {
    currency: string;
    lines: OrderLineView[];
    subtotalMinor: number;
    totalQuantity: number;
}

export interface ScanResult {
    hotelName: string;
    tableNumber: string;
    section: string | null;
    sessionStatus: string;
    newSession: boolean;
}

export interface OrderAuditEntry{
    from: OrderStatus;
    to: OrderStatus;
    actorType: string;
    actorId: string | null;
    actorName: string | null;
    reason: string | null;
    at: string;
}

export interface OrderAuditLineReport{
    lineNo: number;
    itemName: string;
    reason: string;
    reportedBy: string;
    reportedByName: string | null;
    at: string;
}

export interface StaffOrderDetail{
    id: string;
    status: OrderStatus;
    tableNumber: string;
    customerLabel: string;
    currency: string;
    lines: OrderLineView[];
    subtotalMinor: number;
    createdAt: string;
    cancelledAt: string | null;
    cancelledBy: string | null;
    cancelReason: string | null;
    history: OrderAuditEntry[];
    lineReports: OrderAuditLineReport[];
    paymentSource: PaymentSource;
}

export const orderFlowApi = (api: ApiClient) => {
    const hotel = (id: string) => `/api/v1/hotels/${id}`;

    return {
        scan: (token: string) => api.post<ScanResult>("/api/v1/scan", { body: { token } }),
        menu: () => api.get<PublicMenu>("/api/v1/customer/menu"),
        priceCart: (lines: CartLine[]) => api.post<PricedCart>("/api/v1/customer/cart/price", { body: { lines } }),
        placeOrder: (paymentSource: PaymentSource, lines: CartLine[], idempotencyKey: string) => api.post<CustomerOrder>("/api/v1/customer/orders", {
            body: { paymentSource, lines },
            idempotencyKey,
        }),

        myOrders: () => api.get<CustomerOrder[]>("/api/v1/customer/orders"),

        kitchenQueue: (hotelId: string) => api.get<KitchenOrder[]>(`${hotel(hotelId)}/kitchen/orders`),
        orderDetail: (hotelId: string, orderId: string) =>
  api.get<StaffOrderDetail>(
    `${hotel(hotelId)}/kitchen/orders/${orderId}`,
  ),

        accept: (hotelId: string, orderId: string) => api.post<KitchenOrder>(`${hotel(hotelId)}/kitchen/orders/${orderId}/accept`),
        start: (hotelId: string, orderId: string) => api.post<KitchenOrder>(`${hotel(hotelId)}/kitchen/orders/${orderId}/start`),
        markReady: (hotelId: string, orderId: string) => api.post<KitchenOrder>(`${hotel(hotelId)}/kitchen/orders/${orderId}/ready`),
        unavailable: (hotelId: string, orderId: string, lineNo: number, reason: string) => api.post<KitchenOrder>(`${hotel(hotelId)}/kitchen/orders/${orderId}/lines/${lineNo}/unavailable`,
            { body: { reason, alsoMarkMenuItem: true } },
        ),
        cancel: (hotelId: string, orderId: string, reason: string) => api.post(
            `${hotel(hotelId)}/kitchen/orders/${orderId}/cancel`, {body: {reason}},
        ),        
    }
}