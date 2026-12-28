import type { WaiterScope } from "@qr/api";
import { Alert } from "@qr/ui";
import { BellRing } from "lucide-react";
import { useState } from "react";
import { waiter } from "../api";
import { useAuth } from "../auth/AuthContext";
import { useHotel } from "../hotel/HotelContext";
import { useLoad } from "../hooks/useLoad";
import { useRefreshEvery } from "../hooks/useRefreshEvery";
import { MyTables } from "./MyTables";
import { ReadyToServe } from "./ReadyToServe";
import { ToClear } from "./ToClear";

type Tab = "ready" | "tables" | "clear";

export const ServicePage = () => {
    const { hotel, can } = useHotel();
    const { user } = useAuth();
    const [tab, setTab] = useState<Tab>("ready");
    const [scope, setScope] = useState<WaiterScope>("mine");
    const tasks = useLoad(() => waiter.tasks(hotel.id, scope), `tasks:${hotel.id}:${scope}`);

    useRefreshEvery(tasks.reload, 4_000);

    if (!can("DELIVER_ORDERS")) return <Alert tone="info">This screen is for waiters.</Alert>
    
    const waiting = tasks.data?.length ?? 0;
    const tabs: { id: Tab; label: string }[] = [
        { id: "ready", label: waiting > 0 ? `Ready to serve (${waiting})` : "Ready to serve" },
        { id: "tables", label: "Tables" },
        ...(can("CLEAR_TABLE") ? [{ id: "clear" as const, label: "To clear" }] : []),
    ];

    return (
        <div className="space-y-4">
            <header>
                <p className="mb-1 flex items-center gap-2 text-sm font-semibold text-brand-700"><BellRing className="size-4" aria-hidden />Service</p>
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Waiter</h1>
            </header>
            <div role="tablist" aria-label="Service" className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                {tabs.map((t) => (
                    <button
                        key={t.id}
                        role="tab"
                        type="button"
                        aria-selected={tab === t.id}
                        onClick={() => setTab(t.id)}
                        className={`min-h-10 shrink-0 rounded-xl px-4  text-sm font-semibold ${tab === t.id ? "bg-brand-700 text-white" : "bg-white text-slate-600 ring-1 ring-inset ring-slate-200"}`}
                    >
                        {t.label}
                    </button>
                ))}
            </div>
            {tab === "ready" && (
                <ReadyToServe
                    tasks={tasks.data}
                    scope={scope}
                    onScope={setScope}
                    loading={tasks.loading}
                    error={tasks.error}
                    reload={tasks.reload}
                />
            )}
            {tab === "tables" && <MyTables myUserId={user?.id ?? ""} />}
            {tab === "clear" && <ToClear />}
        </div>
    )
}