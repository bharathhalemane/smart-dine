import type { WaiterScope } from "@qr/api";
import { Alert, Badge, Button, Card } from "@qr/ui";
import { Receipt } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { waiter } from "../api";
import { describeError } from "../errors";
import { useHotel } from "../hotel/HotelContext";
import { useLoad } from "../hooks/useLoad";
import { useRefreshEvery } from "../hooks/useRefreshEvery";

/** Tables whose guests are done. Clearing one closes its session so the next guests can scan in. */
export const ToClear = () => {
  const { hotel, can } = useHotel();
  const [scope, setScope] = useState<WaiterScope>("mine");
  const loaded = useLoad(() => waiter.toClear(hotel.id, scope), `to-clear:${hotel.id}:${scope}`);
  useRefreshEvery(loaded.reload, 8_000);
  const [confirming, setConfirming] = useState<string>();
  const [busy, setBusy] = useState<string>();
  const [failure, setFailure] = useState<unknown>();
  const [cleared, setCleared] = useState<string>();

  const clear = async (tableId: string, tableNumber: string, force: boolean) => {
    setBusy(tableId); setFailure(undefined); setCleared(undefined);
    try { await waiter.clear(hotel.id, tableId, force); setCleared(tableNumber); setConfirming(undefined); }
    catch (err) { setFailure(err); } finally { setBusy(undefined); loaded.reload(); }
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-1 rounded-xl bg-slate-100 p-1 text-sm font-semibold" role="group" aria-label="Which tables">
        {(["mine", "all"] as const).map((s) => (
          <button key={s} type="button" aria-pressed={scope === s} onClick={() => setScope(s)}
            className={`min-h-10 flex-1 rounded-lg px-3 ${scope === s ? "bg-white shadow-sm" : "text-slate-500"}`}>
            {s === "mine" ? "My tables" : "Everyone's"}
          </button>
        ))}
      </div>
      {cleared && <Alert tone="success">Table {cleared} is free for the next guests.</Alert>}
      {failure !== undefined && <Alert tone="error">{describeError(failure)}</Alert>}
      {loaded.error !== undefined && !loaded.data && <Alert tone="error">{describeError(loaded.error)}</Alert>}
      {loaded.loading && <p className="text-sm text-slate-500">Loading tables…</p>}
      {loaded.data && loaded.data.length === 0 && (
        <Card className="py-10 text-center"><p className="font-semibold">No tables with guests</p></Card>
      )}
      {loaded.data?.map((t) => (
        <Card key={t.tableId} className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-lg font-bold">Table {t.tableNumber}</h3>
              <p className="text-xs text-slate-500">
                {t.section ?? "No section"} · {t.unassigned ? "nobody's table" : t.mine ? "yours" : t.waiterName}
              </p>
            </div>
            <Badge tone={t.readyToClear ? "success" : "warning"}>{t.readyToClear ? "Ready to clear" : t.sessionStatus === "BILL_REQUESTED" ? "Bill requested" : "Guests seated"}</Badge>
          </div>
          {t.blockedReason && <p className="text-sm text-amber-800">{t.blockedReason}</p>}
          {confirming === t.tableId ? (
            <div className="space-y-2 rounded-xl bg-slate-50 p-3">
              <p className="text-sm font-medium">
                {t.readyToClear ? `Clear table ${t.tableNumber}? Make sure the guests have left.` : `Table ${t.tableNumber} still has ${t.blockedReason ?? "orders in progress"}. Clear it anyway?`}
              </p>
              <div className="flex gap-2">
                <Button variant={t.readyToClear ? "primary" : "danger"} className="flex-1" loading={busy === t.tableId}
                  onClick={() => void clear(t.tableId, t.tableNumber, !t.readyToClear)}>Yes, clear</Button>
                <Button variant="secondary" className="flex-1" onClick={() => setConfirming(undefined)}>Cancel</Button>
              </div>
            </div>
          ) : (
            <div className="flex gap-2">
              <Link to={`../floor/${t.sessionId}`} relative="path"
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-brand-800 ring-1 ring-inset ring-slate-200 hover:bg-slate-50">
                <Receipt className="size-4" aria-hidden /> Bill
              </Link>
              {(t.readyToClear || can("MANAGE_TABLES")) && (
                <Button className="flex-1" variant={t.readyToClear ? "primary" : "secondary"} onClick={() => setConfirming(t.tableId)}>
                  {t.readyToClear ? "Clear table" : "Clear anyway"}
                </Button>
              )}
            </div>
          )}
        </Card>
      ))}
    </div>
  );
};
