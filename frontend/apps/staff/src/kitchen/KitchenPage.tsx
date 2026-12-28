import { Alert, Card } from "@qr/ui";
import { ChefHat, ClipboardList, Clock3, CheckCircle2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { orderFlow } from "../api";
import { useHotel } from "../hotel/HotelContext";
import type { KitchenOrder, StaffOrderDetail } from "@qr/api";
import { KitchenOrderCard } from "./KitchenOrderCard";

type Filter = "ALL" | "READY";

export function KitchenPage() {
  const { hotel, can } = useHotel();
  const [queue, setQueue] = useState<KitchenOrder[]>([]);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [auditOpenId, setAuditOpenId] = useState("");
  const [auditByOrder, setAuditByOrder] = useState<Record<string, StaffOrderDetail>>({});
  const [auditLoadingId, setAuditLoadingId] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");

  const reload = useCallback(async () => {
    try { setQueue(await orderFlow.kitchenQueue(hotel.id)); setError(""); }
    catch { setError("Couldn’t load the kitchen queue."); }
  }, [hotel.id]);
  useEffect(() => { void reload(); const timer = window.setInterval(() => void reload(), 3000); return () => window.clearInterval(timer); }, [reload]);

  async function loadAudit(orderId: string) {
    const detail = await orderFlow.orderDetail(hotel.id, orderId);
    setAuditByOrder((current) => ({ ...current, [orderId]: detail }));
    return detail;
  }
  async function toggleAudit(orderId: string) {
    if (auditOpenId === orderId) { setAuditOpenId(""); return; }
    setAuditOpenId(orderId);
    if (auditByOrder[orderId]) return;
    setAuditLoadingId(orderId);
    try { await loadAudit(orderId); } catch { setError("Couldn’t load the order audit."); }
    finally { setAuditLoadingId(""); }
  }
  async function run(orderId: string, action: () => Promise<unknown>) {
    setBusyId(orderId); setError("");
    try { await action(); await reload(); if (auditOpenId === orderId) await loadAudit(orderId); }
    catch { setError("The order changed. Refreshing the queue."); await reload(); }
    finally { setBusyId(""); }
  }
  function reportUnavailable(orderId: string, lineNo: number, reason: string) {
    void run(orderId, () => orderFlow.unavailable(hotel.id, orderId, lineNo, reason));
  }

  const readyCount = queue.filter((order) => order.status === "READY").length;
  const visibleQueue = useMemo(
    () => {
      const sortedQueue = [...queue].reverse();

      return filter === "READY"
        ? sortedQueue.filter((order) => order.status === "READY")
        : sortedQueue;
    },
    [filter, queue]
  );
  if (!can("KITCHEN_OPERATE")) return <Alert tone="info">You don’t have permission to operate the kitchen.</Alert>;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 flex items-center gap-2 text-sm font-semibold text-brand-700">
            <ChefHat className="size-4" /> KITCHEN OPERATIONS</p>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Kitchen queue</h1>
          <p className="mt-1 text-sm text-stone-600">Active dine-in tickets ready for preparation and service.</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 shadow-sm">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-teal-400 opacity-60" />
            <span className="relative inline-flex size-2 rounded-full bg-teal-600" />
          </span>
          Live updates · 3 sec
        </div>
      </header>
      {error && <Alert tone="error">{error}</Alert>}
      <div className="grid grid-cols-2 gap-3 sm:max-w-xl">
        <Card className="flex items-center gap-3 !p-4">
          <span className="flex size-10 items-center justify-center rounded-xl bg-sky-50 text-brand-700">
            <ClipboardList className="size-5" />
          </span>
          <div>
            <p className="text-2xl font-bold tabular-nums">{queue.length}</p>
            <p className="text-xs font-medium text-stone-500">Active tickets</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 !p-4">
          <span className="flex size-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <CheckCircle2 className="size-5" />
            </span>
            <div>
              <p className="text-2xl font-bold tabular-nums">{readyCount}</p>
              <p className="text-xs font-medium text-stone-500">Ready to serve</p>
          </div>
        </Card>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex gap-2" role="group" aria-label="Filter kitchen queue">
          <button 
          onClick={() => setFilter("ALL")} 
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${filter === "ALL" ? "bg-brand-700 text-white shadow-sm" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"}`}>
            All orders <span className="ml-1 opacity-75">{queue.length}</span>
          </button>
          <button onClick={() => setFilter("READY")}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${filter === "READY" ? "bg-brand-700 text-white shadow-sm" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"}`}>Ready <span className="ml-1 opacity-75">{readyCount}</span>
          </button>
        </div>
        <p className="flex items-center gap-1.5 text-xs text-stone-500"><Clock3 className="size-3.5" /> Updated automatically</p>
      </div>
      {visibleQueue.length > 0 ?
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">{visibleQueue.map((order) => (
          <KitchenOrderCard key={order.id} order={order} busy={busyId === order.id} auditOpen={auditOpenId === order.id} auditLoading={auditLoadingId === order.id} auditDetail={auditByOrder[order.id]}
            onAccept={() => void run(order.id, () => orderFlow.accept(hotel.id, order.id))}
            onStart={() => void run(order.id, () => orderFlow.start(hotel.id, order.id))}
            onReady={() => void run(order.id, () => orderFlow.markReady(hotel.id, order.id))}
            onUnavailable={(lineNo, reason) => reportUnavailable(order.id, lineNo, reason)} onToggleAudit={() => void toggleAudit(order.id)} />
          ))}
        </div> :
        <Card className="py-12 text-center">
          <span className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <ChefHat className="size-6" />
          </span>
          <h2 className="font-semibold">{filter === "READY" ? "No ready orders" : "Kitchen is all caught up"}</h2>
          <p className="mt-1 text-sm text-stone-500">New tickets will appear here automatically.</p>
        </Card>
    }
    </div>
  );
}
