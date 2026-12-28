import type { PaymentRecord } from "@qr/api";
import { Alert, Badge, Card, formatMoney } from "@qr/ui";
import {ArrowLeft, Trash2 } from "lucide-react";
import {useEffect, useRef, useState} from "react";
import {Link, useParams} from 'react-router-dom';
import { floor } from "../api";
import { describeError } from "../errors";
import { useHotel } from "../hotel/HotelContext";
import {useLoad} from "../hooks/useLoad";
import {DiscountForm} from "./DiscountForm";
import {PaymentForm} from "./PaymentForm";

const methodLabel = { CASH: "Cash", UPI: "UPI" , CARD: "Card", ONLINE: "Online"} as const;
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", {hour: "numeric", minute: "2-digit" });

const Row = ({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: "good" | "bad" }) => (
    <div className={`flex justify-between gap-3 py-1 text-sm ${strong ? "text-base font-bold" : ""}`}>
        <dt className="text-slate-600">{label}</dt>
        <dd className={`tabular-nums ${tone === "good" ? "text-teal-700" : tone === "bad" ? "text-rose-700" : ""}`}>{value}</dd>
    </div>
);

export const TableBillPage = () => {
    const { sessionId = "" } = useParams();
    const { hotel, can } = useHotel();
    const loaded = useLoad(async () => {
        const [bill, payments] = await Promise.all([floor.bill(hotel.id, sessionId), floor.payments(hotel.id, sessionId)]);
        return { bill, payments };
    }, `bill:${hotel.id}:${sessionId}`);
    const [removing, setRemoving] = useState<string>();
    const [actionError, setActionError] = useState<unknown>();

    const reload = useRef(loaded.reload);
    reload.current = loaded.reload;
    useEffect(() => {
        const timer = window.setInterval(() => reload.current(), 8_000);
        return () => window.clearInterval(timer);
    }, []);

    if (!can("TAKE_PAYMENT") && !can("DELIVER_ORDERS")) {
        return <Alert tone="info">You do not have access to table bills.</Alert>
    }

    const back = (
        <Link to=".." relative="path" className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-brand-800">
            <ArrowLeft className="size-4" aria-hidden /> All tables
        </Link>
    );

    if (loaded.error !== undefined && !loaded.data) {
        return (
            <div className="space-y-3">
                {back}
                <Alert tone="error">{describeError(loaded.error)}
                    <button className="underline" onClick={loaded.reload}>Try again</button></Alert>
            </div>
        );
    }

    if (!loaded.data) return <div className="space-y-3">{back}<p className="text-sm text-slate-500">Loading the bill...</p></div>

    const { bill, payments } = loaded.data;
    const money = (minor: number) => formatMoney(minor, bill.currency);
    const items = bill.lines.filter((line) => line.type === "ITEM");
    const open = bill.sessionStatus !== "CLOSED";
    const recorded: PaymentRecord[] = payments.filter((p) => p.status === "RECORDED");
    const settled = bill.balanceMinor === 0 && bill.paidMinor > 0;

    const removeDiscount = async (id: string) => {
        setRemoving(id);
        setActionError(undefined);
        try {
            await floor.removeDiscount(hotel.id, sessionId, id);
            loaded.reload();
        } catch (err) {
            setActionError(err);
        } finally {
            setRemoving(undefined);
        }
    };

    return (
        <div className="space-y-4">
            {back}
            <header className="flex flex-wrap items-start justify-between gap-2">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Table {bill.tableNumber}</h1>
                    <p className="text-sm text-slate-500">{bill.billNumber ? `Bill no. ${bill.billNumber}` : "No bill number yet"}</p>
                </div>
                <Badge tone={settled ? "success" : bill.sessionStatus === "BILL_REQUESTED" ? "danger" : "warning"}>
                    {settled ? "Paid" : bill.sessionStatus === "CLOSED" ? "Closed" : bill.sessionStatus === "BILL_REQUESTED" ? "Bill requested" : "Open"}
                </Badge>
            </header>

            {!bill.complete && (
                <Alert tone="info">
                    {bill.ordersInProgress} {bill.ordersInProgress === 1 ? "order is" : "orders are"} still being prepared. The bill grows as food is served.
                </Alert>
            )}
            {actionError !== undefined && <Alert tone="error">{describeError(actionError)}</Alert>}

            <Card className="!p-0">
                <h2 className="border-b border-slate-100 px-4 py-3 text-lg font-bold">Served items</h2>
                {items.length === 0 ? (
                    <p className="px-4 py-6 text-sm text-slate-500">Nothing has been served yet.</p>
                ) : (
                    <ul className="divide-y divide-slate-100 px-4">
                        {items.map((line, index) => (
                            <li key={`${line.orderId}-${index}`} className="flex justify-between gap-3 py-2.5 text-sm">
                                <div className="min-w-0">
                                    <p className="font-medium">{line.quantity} × {line.itemName}{line.variantName ? ` (${line.variantName})` : ""}</p>
                                    {line.options && line.options.length > 0 && <p className="text-xs text-slate-500">{line.options.join(", ")}</p>}
                                    {line.customerLabel && <p className="text-xs text-slate-400">{line.customerLabel}</p>}
                                </div>
                                <p className="shrink-0 tabular-nums">{money(line.lineTotalMinor)}</p>
                            </li>
                        ))}
                    </ul>
                )}
                <dl className="border-t border-slate-100 px-4 py-3">
                    <Row label="Subtotal" value={money(bill.subtotalMinor)} />
                    {bill.discounts.map((d, index) => (
                        <div key={d.id ?? index} className="flex items-center justify-between gap-3 py-1 text-sm">
                            <dt className="min-w-0 text-slate-600">
                                Discount{d.type === "PERCENT" ? ` (${d.value / 1000}%)` : ""}{d.reason ? ` - ${d.reason}` : ""}
                            </dt>
                            <dd className="flex shrink-0 items-center gap-2 tabular-nums">
                                -{money(d.amountMinor)}
                                {d.id && open && can("ADJUST_BILL") && (
                                    <button
                                        type="button"
                                        aria-label="Remove discount"
                                        disabled={removing === d.id}
                                        onClick={() => void removeDiscount(d.id!)}
                                        className="inline-flex size-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-rose-700">
                                        <Trash2 className="size-4" aria-hidden />
                                    </button>
                                )}
                            </dd>
                        </div>
                    ))}
                    {bill.serviceChargeMinor > 0 && <Row label={`service charge (${bill.serviceChargeBps / 100}%)`} value={money(bill.serviceChargeMinor)} />}
                    {bill.taxMinor > 0 && (
                        <Row label={`${bill.taxName ?? "Tax"} (${bill.taxRateBps / 100}%${bill.taxInclusive ? ", included" : ""})`} value={money(bill.taxMinor)} />
                    )}
                    {bill.platformFeeMinor > 0 && <Row label="Platform fee" value={money(bill.platformFeeMinor)} />}
                    <Row label="Total" value={money(bill.totalMinor)} strong />
                    <Row label="Paid" value={money(bill.paidMinor)} />
                    {bill.overpaidMinor > 0
                        ? <Row label="Overpaid" value={money(bill.overpaidMinor)} tone="bad" strong /> :
                        <Row label={bill.balanceMinor === 0 ? "Nothing due" : " Balance due"} value={money(bill.balanceMinor)} tone={bill.balanceMinor === 0 ? "good" : "bad"} strong />}
                </dl>
            </Card>

            {recorded.length > 0 && (
                <Card className="!p-0">
                    <h2 className="border-b border-slate-100 px-4 py-3 text-lg font-bold">Payments</h2>
                    <ul className="divide-y divide-slate-100 px-4">
                        {recorded.map((p) => (
                            <li key={p.id} className="flex justify-between gap-3 py-2.5 text-sm">
                                <div>
                                    <p className="font-medium">{methodLabel[p.method]}{p.paymentSource === "PLATFORM_PAID" ? " (paid in the guest's app)" : ""}</p>
                                    <p className="text-xs text-slate-500">{time(p.receivedAt)}{p.reference ? ` · ${p.reference}` : ""}{p.payerLabel ? ` · ${p.payerLabel}` : ""}</p>
                                </div>
                                <p className="tabular-nums">{money(p.amountMinor)}</p>
                            </li>
                        ))}
                    </ul>
                </Card>
            )}

            {open && bill.balanceMinor > 0 && can("TAKE_PAYMENT") && (
                <Card>
                    <PaymentForm
                        key={bill.balanceMinor}
                        hotelId={hotel.id}
                        sessionId={sessionId}
                        balanceMinor={bill.balanceMinor}
                        onRecorded={loaded.reload} />
                </Card>
            )}
            {open && can("ADJUST_BILL") && items.length > 0 && (
                <Card>
                    <DiscountForm
                        hotelId={hotel.id}
                        sessionId={sessionId}
                        onAdded={loaded.reload} />
                </Card>
            )}
        </div>
    );
};