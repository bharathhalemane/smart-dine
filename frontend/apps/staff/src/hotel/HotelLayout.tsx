import { ApiError, type Hotel } from "@qr/api";
import { AppShell, Button, cn } from "@qr/ui";
import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useParams } from "react-router-dom";
import { LayoutDashboard, QrCode, Settings, ToggleRight, Users, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { hotels } from "../api";
import { useAuth } from "../auth/AuthContext";
import { FullScreenMessage } from "../components/FullScreenMessage";
import { describeError } from "../errors";
import { useLoad } from "../hooks/useLoad";
import { HotelContext } from "./HotelContext";

export const HotelLayout = () => {
    const { hotelId = "" } = useParams();
    const { signOut } = useAuth();
    const loaded = useLoad(async () => {
        const [hotel, mine] = await Promise.all([hotels.get(hotelId), hotels.permissions(hotelId)]);
        return { hotel, mine };
    }, hotelId);
    const [edited, setEdited] = useState<Hotel>();
    useEffect(() => setEdited(undefined), [hotelId]);

    if (loaded.loading) return <FullScreenMessage>Loading...</FullScreenMessage>;
    if (loaded.error !== undefined || !loaded.data) {
        const gone = loaded.error instanceof ApiError && (loaded.error.status === 404 || loaded.error.status === 403);
        return (
            <FullScreenMessage>
                <p>
                    {gone ? "We could not find that hotel, or you do not have access to it." : describeError(loaded.error)}
                </p>
                <div className="mt-4 flex justify-center gap-4">
                    {!gone && <button className="underline" onClick={loaded.reload}>Try again</button>}
                    <Link className="underline" to="/">Your hotels</Link>
                </div>
            </FullScreenMessage>
        );
    }

    const hotel = edited ?? loaded.data.hotel;
    const { roles, permissions } = loaded.data.mine;
    const value = {
        hotel,
        roles,
        permissions,
        can: (p: (typeof permissions)[number]) => permissions.includes(p),
        isOwner: roles.includes("OWNER"),
        setHotel: setEdited,
    };

    const links = [
        { to: ".", label: "Overview", end: true, icon: LayoutDashboard },
        ...(value.can("MANAGE_MENU") ? [{ to: "menu", label: "Menu", end: false, icon: UtensilsCrossed }] : []),
        ...(value.can("TOGGLE_AVAILABILITY") ? [{to: "availability", label: "Availability", end: false, icon: ToggleRight}] : []),
        ...(value.can("MANAGE_TABLES") ? [
            {to: "tables", label: "Tables", end: false, icon: QrCode}]:[]),
        ...(value.can("MANAGE_STAFF") ? [
            { to: "staff", label: "Staff", end: false, icon: Users }] : []),
        ...(value.isOwner ? [
            { to: "settings", label: "Settings", end: false, icon: Settings }] : [])
    ];

    return (
        <HotelContext.Provider value={value}>
            <AppShell
                title={hotel.name}
                actions={
                    <>
                        <Link to="/" className="rounded-lg px-2 py-2 text-sm">Switch</Link>
                        <Button variant="secondary" onClick={() => void signOut()}>Sign out</Button>
                    </>
                }
            >
                {hotel.status !== "ACTIVE" && (
                    <p
                        role="status"
                        className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-inset ring-amber-200"
                    >
                        {hotel.status === "SUSPENDED" ? "This hotel is suspended. Orders are paused until it is reactivated." : "This hotel has been closed."}
                    </p>
                )}
                <nav
                    aria-label="Hotel sections"
                    className="-mx-4 mb-4 overflow-x-auto px-4 sm:mx-0 sm:px-0"
                >
                    <ul className="flex gap-1 border-b border-stone-200">
                        {links.map((l) => (
                            <li key={l.to}>
                                <NavLink
                                    to={l.to}
                                    end={l.end}
                                    className={({ isActive }) => cn(
                                        "inline-flex min-h-11 items-center whitespace-nowrap border-b-2 px-3 text-sm font-medium",
                                        isActive ? "border-brand-600 text-brand-700" : "border-transparent text-stone-600 hover:text-stone-900",
                                    )}>
                                    <l.icon className="mr-1.5 size-4 aria-hidden"/>
                                    {l.label}
                                </NavLink>
                            </li>
                        ))}
                    </ul>
                </nav>
                <Outlet/>
            </AppShell>
        </HotelContext.Provider>
    )
}