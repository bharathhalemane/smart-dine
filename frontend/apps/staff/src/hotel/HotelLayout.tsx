import { ApiError, type Hotel } from "@qr/api";
import { AppShell, Button, cn } from "@qr/ui";
import { ArrowLeftRight, BellRing, LayoutDashboard, LogOut, QrCode, Receipt, Settings, ToggleRight, Users, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useParams } from "react-router-dom";
import { hotels } from "../api";
import { useAuth } from "../auth/AuthContext";
import { FullScreenMessage } from "../components/FullScreenMessage";
import { describeError } from "../errors";
import { useLoad } from "../hooks/useLoad";
import { HotelContext } from "./HotelContext";

/** Loads one hotel and what the signed-in person may do in it, then shows only the navigation they can use. */
export function HotelLayout() {
  const { hotelId = "" } = useParams();
  const { signOut } = useAuth();
  const loaded = useLoad(async () => {
    const [hotel, mine] = await Promise.all([hotels.get(hotelId), hotels.permissions(hotelId)]);
    return { hotel, mine };
  }, hotelId);
  const [edited, setEdited] = useState<Hotel>();
  useEffect(() => setEdited(undefined), [hotelId]);
  const { pathname } = useLocation();
  const tabs = useRef<HTMLElement>(null);
  // On a phone the tabs scroll sideways: keep the current one in view after every navigation.
  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    tabs.current?.querySelector('[aria-current="page"]')?.scrollIntoView?.({ inline: "center", block: "nearest", behavior: reduce ? "auto" : "smooth" });
  }, [pathname]);

  if (loaded.loading) return <FullScreenMessage>Loading...</FullScreenMessage>;
  if (loaded.error !== undefined || !loaded.data) {
    const gone = loaded.error instanceof ApiError && (loaded.error.status === 404 || loaded.error.status === 403);
    return (
      <FullScreenMessage>
        <p>{gone ? "We could not find that hotel, or you do not have access to it." : describeError(loaded.error)}</p>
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

  const links: { to: string; label: string; end: boolean; icon: LucideIcon }[] = [
    { to: ".", label: "Overview", end: true, icon: LayoutDashboard },
    ...(value.can("MANAGE_MENU") ? [{ to: "menu", label: "Menu", end: false, icon: UtensilsCrossed }] : []),
    ...(value.can("TOGGLE_AVAILABILITY") ? [{ to: "availability", label: "Availability", end: false, icon: ToggleRight }] : []),
    ...(value.can("DELIVER_ORDERS") ? [{ to: "service", label: "Service", end: false, icon: BellRing }] : []),
    ...(value.can("TAKE_PAYMENT") || value.can("DELIVER_ORDERS") ? [{
      to: "floor", label: "Bills", end: false, icon: Receipt
    }] : []),
    ...(value.can("MANAGE_TABLES") ? [{ to: "tables", label: "Tables", end: false, icon: QrCode }] : []),
    ...(value.can("MANAGE_STAFF") ? [{ to: "staff", label: "Staff", end: false, icon: Users }] : []),
    ...(value.can("KITCHEN_OPERATE") ? [{to: "kitchen", label: "Kitchen", end: false, icon: UtensilsCrossed}]: []),
    ...(value.isOwner ? [{ to: "settings", label: "Settings", end: false, icon: Settings }] : []),
  ];

  return (
    <HotelContext.Provider value={value}>
      <AppShell
        title={hotel.name}
        actions={
          <>
            <Link to="/" className="inline-flex min-h-10 items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold text-brand-800 transition hover:bg-slate-100">
              <ArrowLeftRight className="size-4" aria-hidden />
              <span className="sr-only sm:not-sr-only">Switch</span>
            </Link>
            <Button variant="secondary" onClick={() => void signOut()}>
              <LogOut className="size-4" aria-hidden />
              <span className="sr-only sm:not-sr-only">Sign out</span>
            </Button>
          </>
        }
      >
        {hotel.status !== "ACTIVE" && (
          <p role="status" className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-inset ring-amber-200">
            {hotel.status === "SUSPENDED" ? "This hotel is suspended. Orders are paused until it is reactivated." : "This hotel has been closed."}
          </p>
        )}
        <nav ref={tabs} aria-label="Hotel sections" className="no-scrollbar -mx-4 mb-5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          <ul className="inline-flex min-w-full gap-1 rounded-2xl border border-slate-200 bg-white p-1 shadow-card sm:min-w-0">
            {links.map((l) => (
              <li key={l.to} className="shrink-0">
                <NavLink
                  to={l.to}
                  end={l.end}
                  className={({ isActive }) =>
                    cn(
                      "inline-flex min-h-10 items-center whitespace-nowrap rounded-xl px-3.5 text-sm font-semibold transition duration-150 ease-soft",
                      isActive
                        ? "bg-brand-700 text-white shadow-sm shadow-brand-900/20"
                        : "text-slate-600 hover:bg-slate-50 hover:text-brand-800",
                    )
                  }
                >
                  <l.icon className="mr-1.5 size-4" aria-hidden />
                  {l.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div key={pathname} className="animate-page-in">
          <Outlet />
        </div>
      </AppShell>
    </HotelContext.Provider>
  );
}

