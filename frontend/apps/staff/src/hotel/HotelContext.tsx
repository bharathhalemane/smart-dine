import type { Hotel, HotelRole, Permission } from "@qr/api";
import { createContext, useContext } from "react";

export interface HotelState {
    hotel: Hotel;
    roles: HotelRole[];
    permissions: Permission[];
    can: (p: Permission) => boolean;
    isOwner: boolean;
    setHotel: (h: Hotel) => void;
}

export const HotelContext = createContext<HotelState | null>(null);

export const useHotel = (): HotelState => {
    const value = useContext(HotelContext);
    if (!value) throw new Error("useHotel must be used inside HotelLayout");
    return value;
}