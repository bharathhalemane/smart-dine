import { ArrowLeft, ReceiptText, Clock3, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Alert, Card } from "@qr/ui";
import { customerApi, customerBilling } from "../api/customerApi";
import type { CustomerBill, CustomerOrder, CustomerPaymentOptions } from "../api/customerApi";
import { BillSummary } from "../components/BillSummary";
import { InProgressOrders } from "../components/InProgressOrders";
import { PayPanel } from "../components/PayPanel";

interface Loaded { bill: CustomerBill; options: CustomerPaymentOptions; orders: CustomerOrder[]; }
export function BillPage({ refreshMs = 5000, pollMs, maxPolls }: { refreshMs?: number; pollMs?: number; maxPolls?: number }) {
  const [data, setData] = useState<Loaded>();  
  const [error, setError] = useState("");
  const [restaurant, setRestaurant] = useState("");
  const active = useRef(true);

  const load = useCallback(async () => {
    try {
      const [bill, options, orders] = await Promise.all([
        customerBilling.bill(), 
        customerBilling.paymentOptions(), 
        customerApi.myOrders().catch(() => [] as CustomerOrder[])
      ]);

      if (active.current) { 
        setData({ bill, options, orders }); 
        setError("");
      }
    } catch { 
      if (active.current) setError("Scan the table QR code to see the bill for this visit."); 
    }
  }, []);

  useEffect(() => {
    let on = true;
    customerApi.menu().then((menu) => {
      if (on) setRestaurant(menu.hotelName);
    }, () => undefined);
    return () => { on = false; };
  }, []);

  useEffect(() => { 
    active.current = true; 
    void load(); 
    const timer = window.setInterval(() => void load(), refreshMs); 
    return () => { 
      active.current = false; window.clearInterval(timer); 
    }; 
  }, [load, refreshMs]);

  const billedOrderIds = new Set(data?.bill.lines.map((line) => line.orderId) ?? []);
  const inProgress = (data?.orders ?? []).filter((order) => ["PENDING", "ACCEPTED", "PREPARING", "READY"].includes(order.status) && !billedOrderIds.has(order.id));


  const waiting = !!data && data.bill.ordersBilled === 0 && data.bill.ordersInProgress > 0;

  return <main className="mx-auto min-h-screen max-w-xl space-y-4 bg-[#F9F9FE] px-4 pb-10 pt-5 sm:pt-8">
    <header className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-brand-700 text-white shadow-sm">
          <ReceiptText className="size-5" />
        </span>
        <div className="min-w-0">
          {restaurant && <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">{restaurant}</p>}
          <h1 className="text-xl font-bold sm:text-2xl">{data ? `Bill · Table ${data.bill.tableNumber}` : "Your bill"}</h1>
          {data?.bill.billNumber && <p className="text-xs text-slate-500">Bill no. {data.bill.billNumber}</p>}
        </div>
      </div>
      <Link className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-brand-800 shadow-sm" to="/orders">
      <ArrowLeft className="size-3.5" /> Orders</Link>
    </header>
    {!data && !error && 
    <Card className="py-8 text-center">
      <p className="text-sm text-slate-500">Loading your bill…</p>
      </Card>
      }
    {!data && error && <Alert tone="error">{error}</Alert>}

    {/* {data && <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs">
      <span className="flex items-center gap-2 font-medium text-slate-600">
        <span className="size-2 rounded-full bg-teal-500" /> Bill updates automatically</span>
        <span className="text-slate-400">Every 5 seconds</span>
      </div>} */}
    {data && waiting && <Card className="!p-4">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-brand-700">
          <Clock3 className="size-5" />
        </span>
        <div>
          <h2 className="font-bold">Your bill is not ready yet</h2>
          <p className="mt-1 text-sm leading-5 text-slate-600">Items are added to your bill when they are served. Come back here once your food arrives to see the total and pay.</p>
        </div>
      </div>
    </Card>
    }

    {data && <InProgressOrders orders={inProgress} />}
    {data && !waiting && <>
      <Card className="overflow-hidden !p-0">
        <div className="border-b border-slate-100 px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold">Order summary</h2>
              <p className="mt-0.5 text-xs text-slate-500">Your served items and charges</p>
            </div>
            <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-800">{data.bill.complete ? "Final bill" : "Current bill"}</span>
          </div>
        </div>
        <div className="p-4">
          <BillSummary bill={data.bill} />
        </div>
      </Card>
      <PayPanel bill={data.bill} options={data.options} onSettled={() => void load()} {...(pollMs !== undefined && { pollMs })} {...(maxPolls !== undefined && { maxPolls })} />
    </>}
    {data && <p className="flex items-center justify-center gap-1.5 pb-2 text-center text-[11px] text-slate-400"><ShieldCheck className="size-3.5" /> Payments are securely processed. Please verify the amount before paying.</p>}
  </main>;
}
