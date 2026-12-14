import { Button, Card } from "@qr/ui";
import type { KitchenOrder, StaffOrderDetail } from "@qr/api";
import { OrderAuditPanel } from "./OrderAuditPanel";

export function KitchenOrderCard({
  order,
  busy,
  auditOpen,
  auditLoading,
  auditDetail,
  onAccept,
  onStart,
  onReady,
  onUnavailable,
  onToggleAudit,
}: {
  order: KitchenOrder;
  busy: boolean;
  auditOpen: boolean;
  auditLoading: boolean;
  auditDetail?: StaffOrderDetail;
  onAccept: () => void;
  onStart: () => void;
  onReady: () => void;
  onUnavailable: (lineNo: number, reason: string) => void;
  onToggleAudit: () => void;
}) {
  return (
    <Card className="space-y-3">
      <div>
        <h3 className="font-semibold">
          Table {order.tableNumber} · {order.customerLabel}
        </h3>
        <p className="text-sm text-stone-600">
          {order.status.replaceAll("_", " ")} · {new Date(order.statusSince).toLocaleTimeString()}
        </p>
      </div>

      <ul className="space-y-2">
        {order.lines.map((line, lineNo) => (
          <li key={`${order.id}-${lineNo}`} className="border-t pt-2">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <span>
                {line.quantity} × {line.itemName}
                {line.variantName && ` · ${line.variantName}`}
                {line.options.map((option) => ` · ${option.optionName}`).join("")}
                {line.note && <small className="block">Note: {line.note}</small>}
                {line.status === "UNAVAILABLE" && (
                  <small className="block text-red-700">{line.statusNote}</small>
                )}
              </span>

              {line.status === "ACTIVE" && order.status !== "READY" && (
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={() => {
                    const reason = window.prompt(`Why is “${line.itemName}” unavailable?`);
                    if (reason?.trim()) onUnavailable(lineNo, reason.trim());
                  }}
                >
                  Report unavailable
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap gap-2">
        {order.status === "PENDING" && <Button loading={busy} onClick={onAccept}>Accept</Button>}
        {order.status === "ACCEPTED" && <Button loading={busy} onClick={onStart}>Start preparing</Button>}
        {order.status === "PREPARING" && <Button loading={busy} onClick={onReady}>Mark ready</Button>}
        <Button variant="secondary" disabled={busy || auditLoading} onClick={onToggleAudit}>
          {auditOpen ? "Hide audit" : "View audit"}
        </Button>
      </div>

      {auditOpen && <OrderAuditPanel detail={auditDetail} loading={auditLoading} />}
    </Card>
  );
}
