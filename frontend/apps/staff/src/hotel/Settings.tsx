import { Building2, Landmark, ReceiptText, ShieldCheck, Wallet, type LucideIcon } from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";
import { Alert, Card, cn } from "@qr/ui";
import { hotels } from "../api";
import { BillingProfileCard } from "../billing/BillingProfileCard";
import { PaymentSettingsCard } from "../payments/PaymentSettingsCard";
import { RouteOnboardingCard } from "../payout/RouteOnboardingCard";
import { HotelForm } from "./HotelForm";
import { useHotel } from "./HotelContext";
import { StaffPermissions } from "./StaffPermissions";

const sections: { to: string; label: string; end: boolean; icon: LucideIcon }[] = [
    { to: ".", label: "General", end: true, icon: Building2 },
    { to: "access", label: "Staff access", end: false, icon: ShieldCheck },
    { to: "billing", label: "Billing", end: false, icon: ReceiptText },
    { to: "payments", label: "Payments", end: false, icon: Wallet },
    { to: "payouts", label: "Payouts", end: false, icon: Landmark },
];

/** The Settings tab: owner only, with one small tab bar so each kind of setting has its own page. */
export const Settings = () => {
    const { isOwner } = useHotel();
    if (!isOwner) return <Alert tone="info">Only the owner can change the hotel's details.</Alert>;

    return (
        <div className="space-y-4">
            <nav aria-label="Settings sections" className="no-scrollbar -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                <ul className="inline-flex gap-1.5">
                    {sections.map((s) => (
                        <li key={s.to} className="shrink-0">
                            <NavLink
                                to={s.to}
                                end={s.end}
                                className={({ isActive }) =>
                                    cn(
                                        "inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-sm font-medium ring-1 ring-inset transition duration-150",
                                        isActive
                                            ? "bg-brand-50 text-brand-900 ring-brand-200"
                                            : "bg-white text-stone-600 ring-stone-200 hover:bg-stone-50 hover:text-stone-900",
                                    )
                                }
                            >
                                <s.icon className="size-4" aria-hidden />
                                {s.label}
                            </NavLink>
                        </li>
                    ))}
                </ul>
            </nav>
            <Outlet />
        </div>
    );
};

export const GeneralSettings = () => {
    const { hotel, setHotel } = useHotel();
    return (
        <Card className="max-w-lg">
            <h2 className="mb-4 text-lg font-semibold">Hotel details</h2>
            <HotelForm
                initial={hotel}
                submitLabel="Save changes"
                onSubmit={async (v) => setHotel(await hotels.update(hotel.id, { name: v.name, address: v.address, timezone: v.timezone }))}
            />
        </Card>
    );
};

export const AccessSettings = () => <StaffPermissions />;

export const BillingSettings = () => {
    const { hotel } = useHotel();
    return (
        <div className="max-w-3xl">
            <BillingProfileCard key={hotel.id} hotelId={hotel.id} />
        </div>
    );
};

export const PayoutSettings = () => {
    const { hotel } = useHotel();
    return (
        <div className="max-w-3xl">
            <RouteOnboardingCard key={hotel.id} hotelId={hotel.id} />
        </div>
    );
};

export const PaymentsSettings = () => {
    const { hotel } = useHotel();
    return (
        <div className="max-w-3xl">
            <PaymentSettingsCard key={hotel.id} hotelId={hotel.id} />
        </div>
    );
};
