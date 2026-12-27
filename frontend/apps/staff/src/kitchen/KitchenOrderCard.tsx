import { Button, Card } from "@qr/ui";
import type { KitchenOrder, StaffOrderDetail } from "@qr/api";
import { Clock3, Eye, Flame, CheckCircle2 } from "lucide-react";
import { OrderAuditPanel } from "./OrderAuditPanel";

const statusStyles: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-800 ring-amber-200",
  ACCEPTED: "bg-sky-50 text-sky-800 ring-sky-200",
  PREPARING: "bg-orange-50 text-orange-800 ring-orange-200",
  READY: "bg-teal-50 text-teal-800 ring-teal-200",
};
export function KitchenOrderCard({ order, busy, auditOpen, auditLoading, auditDetail, onAccept, onStart, onReady, onUnavailable, onToggleAudit }: {
  order: KitchenOrder; busy: boolean; auditOpen: boolean; auditLoading: boolean; auditDetail?: StaffOrderDetail;
  onAccept: () => void; onStart: () => void; onReady: () => void; onUnavailable: (lineNo: number, reason: string) => void; onToggleAudit: () => void;
}) {
  const status = order.status.replaceAll("_", " ");
  return <Card className="flex h-full flex-col gap-4 !p-4 transition duration-150 hover:-translate-y-0.5 hover:shadow-md">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Table {order.tableNumber}</p>
        <h3 className="mt-0.5 text-lg font-bold">{order.customerLabel}</h3>
        <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
          <Clock3 className="size-3.5" />
          {new Date(order.statusSince).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </p>
      </div>
      <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${statusStyles[order.status] ?? "bg-slate-100 text-slate-700 ring-slate-200"}`}>
        {order.status === "PREPARING" ? <Flame className="size-3" /> : order.status === "READY" ? <CheckCircle2 className="size-3" /> : null}{status}
      </span>
    </div>
    <ul className="flex-1 divide-y divide-slate-100 rounded-xl bg-slate-50 px-3">
      {order.lines.map((line, lineNo) =>
        <li key={`${order.id}-${lineNo}`} className="py-2.5 text-sm">
          <div className="flex items-start justify-between gap-2">
            <span className="min-w-0">
              <span className="mr-2 inline-flex min-w-6 justify-center rounded-md bg-white px-1.5 py-0.5 text-xs font-bold text-brand-800 ring-1 ring-slate-200">{line.quantity}×</span>
              <span className="font-semibold text-slate-800">{line.itemName}</span>
              {line.variantName &&
                <span className="text-slate-600"> · {line.variantName}</span>
              }
              {line.options.map((option) => ` · ${option.optionName}`).join("")}
              {line.note && 
                <small className="mt-1 block pl-8 text-slate-500">Note: {line.note}</small>
              }
              {line.status === "UNAVAILABLE" && 
                <small className="mt-1 block pl-8 text-red-700">{line.statusNote}</small>
              }
            </span>
            {line.status === "ACTIVE" && order.status !== "READY" &&
              <button className="shrink-0 text-xs font-semibold text-red-700 underline underline-offset-2"
                disabled={busy}
                onClick={() => {
                  const reason = window.prompt(`Why is “${line.itemName}” unavailable?`);
                  if (reason?.trim()) onUnavailable(lineNo, reason.trim());
                }}>Unavailable</button>
                }
          </div>
        </li>)
      }
    </ul>
    <div className="flex flex-wrap gap-2">
      {order.status === "PENDING" && <Button block loading={busy} onClick={onAccept}>Accept order</Button>}
      {order.status === "ACCEPTED" && <Button block loading={busy} onClick={onStart}>Start preparing</Button>}
      {order.status === "PREPARING" && <Button block loading={busy} onClick={onReady}>Mark ready</Button>}
      <Button block variant="secondary" disabled={busy || auditLoading} onClick={onToggleAudit}><Eye className="size-4" /> {auditOpen ? "Hide audit" : "View audit"}</Button>
    </div>
    {auditOpen && <OrderAuditPanel detail={auditDetail} loading={auditLoading} />}
  </Card>;
}
