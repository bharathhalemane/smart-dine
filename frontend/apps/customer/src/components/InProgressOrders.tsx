import { ChefHat } from "lucide-react";
import { Card } from "@qr/ui";
import type { CustomerOrder } from "../api/customerApi";

const LABEL: Record<string, string> = {
  PENDING: "Waiting for the kitchen",
  ACCEPTED: "Accepted",
  PREPARING: "Being prepared",
  READY: "Ready to serve",
};

/** Orders that are not served yet, so they are not on the bill yet. */
export function InProgressOrders({ orders }: { orders: CustomerOrder[] }) {
  if (orders.length === 0) return null;
  return (
    <Card className="space-y-3">
      <div className="flex items-start gap-2">
        <ChefHat className="mt-0.5 size-5 shrink-0 text-brand-700" aria-hidden />
        <div>
          <h2 className="font-semibold">On its way</h2>
          <p className="text-sm text-stone-600">These items are added to your bill when they are served.</p>
        </div>
      </div>
      {orders.map((order) => (
        <div key={order.id} className="rounded-xl bg-stone-50 p-3">
          <p className="mb-1 text-xs font-semibold text-brand-800">{LABEL[order.status] ?? order.status}</p>
          <ul className="space-y-0.5 text-sm">
            {order.lines
              .filter((line) => line.status !== "UNAVAILABLE")
              .map((line, index) => (
                <li key={`${order.id}-${index}`}>
                  {line.quantity} × {line.itemName}
                  {line.variantName && <span className="text-stone-600"> · {line.variantName}</span>}
                </li>
              ))}
          </ul>
        </div>
      ))}
    </Card>
  );
}
