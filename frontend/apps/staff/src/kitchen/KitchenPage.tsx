import { Alert } from "@qr/ui";
import { useCallback, useEffect, useState } from "react";
import { orderFlow } from "../api";
import { useHotel } from "../hotel/HotelContext";
import type { KitchenOrder, StaffOrderDetail } from "@qr/api";
import { KitchenOrderCard } from "./KitchenOrderCard";

export function KitchenPage() {
  const { hotel, can } = useHotel();
  const [queue, setQueue] = useState<KitchenOrder[]>([]);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [auditOpenId, setAuditOpenId] = useState("");
  const [auditByOrder, setAuditByOrder] = useState<Record<string, StaffOrderDetail>>({});
  const [auditLoadingId, setAuditLoadingId] = useState("");

  const reload = useCallback(async () => {
    try {
      setQueue(await orderFlow.kitchenQueue(hotel.id));
      setError("");
    } catch {
      setError("Couldn’t load the kitchen queue.");
    }
  }, [hotel.id]);

  useEffect(() => {
    void reload();
    const timer = window.setInterval(() => void reload(), 3000);
    return () => window.clearInterval(timer);
  }, [reload]);

  async function loadAudit(orderId: string) {
    const detail = await orderFlow.orderDetail(hotel.id, orderId);
    setAuditByOrder((current) => ({ ...current, [orderId]: detail }));
    return detail;
  }

  async function toggleAudit(orderId: string) {
    if (auditOpenId === orderId) {
      setAuditOpenId("");
      return;
    }

    setAuditOpenId(orderId);
    if (auditByOrder[orderId]) return;

    setAuditLoadingId(orderId);
    try {
      await loadAudit(orderId);
    } catch {
      setError("Couldn’t load the order audit.");
    } finally {
      setAuditLoadingId("");
    }
  }

  async function run(orderId: string, action: () => Promise<unknown>) {
    setBusyId(orderId);
    setError("");
    try {
      await action();
      await reload();
      if (auditOpenId === orderId) await loadAudit(orderId);
    } catch {
      setError("The order changed. Refreshing the queue.");
      await reload();
    } finally {
      setBusyId("");
    }
  }

  function reportUnavailable(orderId: string, lineNo: number, reason: string) {
    void run(orderId, () =>
      orderFlow.unavailable(hotel.id, orderId, lineNo, reason),
    );
  }

  if (!can("KITCHEN_OPERATE")) {
    return <Alert tone="info">You don’t have permission to operate the kitchen.</Alert>;
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Kitchen queue</h2>
      {error && <Alert tone="error">{error}</Alert>}

      {queue.map((order) => (
        <KitchenOrderCard
          key={order.id}
          order={order}
          busy={busyId === order.id}
          auditOpen={auditOpenId === order.id}
          auditLoading={auditLoadingId === order.id}
          auditDetail={auditByOrder[order.id]}
          onAccept={() => void run(order.id, () => orderFlow.accept(hotel.id, order.id))}
          onStart={() => void run(order.id, () => orderFlow.start(hotel.id, order.id))}
          onReady={() => void run(order.id, () => orderFlow.markReady(hotel.id, order.id))}
          onUnavailable={(lineNo, reason) =>
            reportUnavailable(order.id, lineNo, reason)
          }
          onToggleAudit={() => void toggleAudit(order.id)}
        />
      ))}

      {queue.length === 0 && !error && (
        <p className="text-stone-600">No orders waiting for the kitchen.</p>
      )}
    </div>
  );
}
