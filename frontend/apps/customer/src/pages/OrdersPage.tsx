import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { customerApi } from "../api/customerApi";
import type { CustomerOrder } from "../api/customerApi";
import { OrderStatusCard } from "../components/OrderStatusCard";

export function OrdersPage() {
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const refresh = async () => {
      try {
        const result = await customerApi.myOrders();
        if (active) {
          setOrders(result);
          setError("");
        }
      } catch {
        if (active) setError("Scan the table QR code to see orders for this visit.");
      }
    };

    void refresh();
    const timer = window.setInterval(() => void refresh(), 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Order status</h1>
        <div className="flex gap-4">
          <Link className="underline" to="/bill">Bill &amp; pay</Link>
          <Link className="underline" to="/menu">Back to menu</Link>
        </div>
      </header>
      {error && <p role="alert">{error}</p>}
      {orders.map((order) => <OrderStatusCard key={order.id} order={order} />)}
      {!error && orders.length === 0 && (
        <p className="text-stone-600">No orders yet.</p>
      )}
    </main>
  );
}