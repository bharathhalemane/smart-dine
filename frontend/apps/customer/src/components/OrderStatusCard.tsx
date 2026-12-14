import { Card } from "@qr/ui";
import type { CustomerOrder } from "../api/customerApi";

export function OrderStatusCard({ order }: { order: CustomerOrder }) {
  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold">Order · Table {order.tableNumber}</h3>
        <span aria-live="polite">{order.status.replaceAll("_", " ")}</span>
      </div>
      <ul className="mt-2 text-sm">
        {order.lines.map((line, index) => (
          <li key={`${order.id}-${index}`}>
            {line.quantity} × {line.itemName}
            {line.variantName && ` · ${line.variantName}`}
            {line.status === "UNAVAILABLE" && (
              <span className="block text-red-700">
                Unavailable: {line.statusNote}
              </span>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}