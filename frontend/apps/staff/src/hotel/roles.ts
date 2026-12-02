import type { HotelRole } from '@qr/api';

export const roleLabel: Record<HotelRole, string> = {
    OWNER: "Owner",
    MANAGER: "Manager",
    KITCHEN: "Kitchen",
    WAITER: "Waiter",
    CASHIER: "Cashier",
};