import { mergePrintableLines, type PrintableBill } from "@qr/api";
import { Alert, Button, formatMoney } from "@qr/ui";
import { ArrowLeft, Printer } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { floor } from "../api";
import { describeError } from "../errors";
import { useHotel } from "../hotel/HotelContext";
import { useLoad } from "../hooks/useLoad";

type Paper = "a4" | "80mm" | "58mm";

const PAPERS: { value: Paper; label: string }[] = [
  { value: "a4", label: "A4" },
  { value: "80mm", label: "Receipt 80 mm" },
  { value: "58mm", label: "Receipt 58 mm" },
];

/** Page size the browser's print dialog starts with. Receipt paper has no fixed length, so it is "auto". */
const PAGE_CSS: Record<Paper, string> = {
  a4: "size: A4; margin: 12mm;",
  "80mm": "size: 80mm auto; margin: 3mm;",
  "58mm": "size: 58mm auto; margin: 2mm;",
};

const SHEET: Record<Paper, string> = {
  a4: "w-full max-w-[190mm] p-6 text-sm",
  "80mm": "w-[74mm] max-w-full p-2 text-[12px] leading-snug",
  "58mm": "w-[52mm] max-w-full p-1.5 text-[10.5px] leading-snug",
};

/**
 * Hide everything except the bill when printing. Elements that are neither the bill, inside it, nor one of its
 * ancestors are removed from the page, so no blank pages are printed after it.
 */
const printCss = (paper: Paper) => `
@media print {
  @page { ${PAGE_CSS[paper]} }
  html, body { background: #fff !important; }
  body *:not(.print-area):not(:has(.print-area)):not(.print-area *) { display: none !important; }
  .print-area { margin: 0 auto !important; border: 0 !important; box-shadow: none !important; }
}`;

const methodLabel = { CASH: "Cash", UPI: "UPI", CARD: "Card", ONLINE: "Online" } as const;
const stamp = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

const store = {
  read: (key: string): string | null => {
    try { return window.localStorage.getItem(key); } catch { return null; }
  },
  write: (key: string, value: string) => {
    try { window.localStorage.setItem(key, value); } catch { /* private window: the mark just is not remembered */ }
  },
};

const Line = ({ label, value, strong, muted }: { label: string; value: string; strong?: boolean; muted?: boolean }) => (
  <div className={`flex justify-between gap-3 py-0.5 ${strong ? "border-t border-slate-800 pt-1 text-[1.15em] font-bold" : ""} ${muted ? "text-slate-600" : ""}`}>
    <span className="min-w-0">{label}</span>
    <span className="shrink-0 tabular-nums">{value}</span>
  </div>
);

/** The bill as it comes out of the printer. Black on white, no colours, so it works on thermal paper. */
const Sheet = ({ bill, paper, duplicate }: { bill: PrintableBill; paper: Paper; duplicate: boolean }) => {
  const money = (minor: number) => formatMoney(minor, bill.currency);
  const { restaurant: r } = bill;
  const taxLabel = `${bill.taxName ?? "Tax"} (${bill.taxRateBps / 100}%${bill.taxInclusive ? ", included" : ""})`;
  return (
    <article className={`print-area mx-auto rounded-lg border border-slate-300 bg-white text-black shadow-sm ${SHEET[paper]}`}>
      <div className="text-center">
        <p className="inline-block rounded border-2 border-black px-3 py-0.5 text-[1.3em] font-extrabold tracking-wide">
          {bill.paid ? "PAID" : "BILL"}
        </p>
        {duplicate && <p className="mt-1 text-[1.05em] font-bold tracking-widest">DUPLICATE</p>}
        <h1 className="mt-2 text-[1.35em] font-bold">{r.name}</h1>
        {r.legalName && r.legalName !== r.name && <p>{r.legalName}</p>}
        {r.address && <p>{r.address}</p>}
        {r.state && <p>{r.state}</p>}
        {r.phone && <p>Phone: {r.phone}</p>}
        {r.gstin && <p>GSTIN: {r.gstin}</p>}
      </div>

      <div className="my-2 border-y border-dashed border-slate-500 py-1">
        <Line label={bill.billNumber ? `Bill no. ${bill.billNumber}` : "Bill no. pending"} value={`Table ${bill.tableNumber}`} />
        <p className="tabular-nums">{stamp(bill.generatedAt)}</p>
      </div>

      <ul className="space-y-1">
        {mergePrintableLines(bill.lines).map((line, index) => (
          <li key={index}>
            <div className="flex justify-between gap-3">
              <span className="min-w-0 font-medium">
                {line.quantity} × {line.name}{line.variant ? ` (${line.variant})` : ""}
              </span>
              <span className="shrink-0 tabular-nums">{money(line.lineTotalMinor)}</span>
            </div>
            {(line.quantity > 1 || (line.options?.length ?? 0) > 0) && (
              <p className="pl-3 text-slate-600">
                {line.quantity > 1 ? `${money(line.unitPriceMinor)} each` : ""}
                {line.quantity > 1 && (line.options?.length ?? 0) > 0 ? " · " : ""}
                {(line.options ?? []).join(", ")}
              </p>
            )}
          </li>
        ))}
      </ul>

      <div className="mt-2 border-t border-dashed border-slate-500 pt-1">
        <Line label="Subtotal" value={money(bill.subtotalMinor)} />
        {bill.discounts.map((d, index) => (
          <Line key={index} label={d.label} value={`−${money(d.amountMinor)}`} />
        ))}
        {bill.serviceChargeMinor > 0 && (
          <Line label={`Service charge (${bill.serviceChargeBps / 100}%)`} value={money(bill.serviceChargeMinor)} />
        )}
        {bill.taxMinor > 0 && <Line label={taxLabel} value={money(bill.taxMinor)} />}
        {bill.platformFeeMinor > 0 && <Line label="Platform fee" value={money(bill.platformFeeMinor)} />}
        <Line label="Total" value={money(bill.totalMinor)} strong />
      </div>

      {bill.payments.length > 0 && (
        <div className="mt-2 border-t border-dashed border-slate-500 pt-1">
          {bill.payments.map((p, index) => (
            <Line key={index} label={`Paid by ${methodLabel[p.method]}`} value={money(p.amountMinor)} muted />
          ))}
          <Line label="Total paid" value={money(bill.paidMinor)} />
        </div>
      )}
      {bill.paid ? (
        <p className="mt-2 text-center font-bold">Paid in full. Thank you!</p>
      ) : (
        <Line label="Balance due" value={money(bill.balanceMinor)} strong />
      )}
      {!bill.complete && (
        <p className="mt-2 text-center text-slate-700">Some orders are still being prepared. The amount may change.</p>
      )}
      {!bill.paid && bill.complete && <p className="mt-2 text-center text-slate-700">Thank you for dining with us.</p>}
    </article>
  );
};

/** Print-ready bill for one table: A4 or 58/80 mm receipt paper, through the browser's print dialog. */
export const PrintBillPage = () => {
  const { sessionId = "" } = useParams();
  const { hotel, can } = useHotel();
  const loaded = useLoad(() => floor.printable(hotel.id, sessionId), `print:${hotel.id}:${sessionId}`);
  const [paper, setPaper] = useState<Paper>(() => {
    const saved = store.read("staff.printPaper");
    return saved === "a4" || saved === "80mm" || saved === "58mm" ? saved : "a4";
  });
  const [printedKeys, setPrintedKeys] = useState<Record<string, true>>({});

  if (!can("TAKE_PAYMENT") && !can("DELIVER_ORDERS")) {
    return <Alert tone="info">You do not have access to table bills.</Alert>;
  }

  const back = (
    <Link to=".." relative="path" className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-brand-800">
      <ArrowLeft className="size-4" aria-hidden /> Back to the bill
    </Link>
  );
  if (loaded.error !== undefined && !loaded.data) {
    return (
      <div className="space-y-3">
        {back}
        <Alert tone="error">{describeError(loaded.error)} <button className="underline" onClick={loaded.reload}>Try again</button></Alert>
      </div>
    );
  }
  if (!loaded.data) return <div className="space-y-3">{back}<p className="text-sm text-slate-500">Getting the bill ready…</p></div>;

  const bill = loaded.data;
  if (bill.lines.length === 0) {
    return <div className="space-y-3">{back}<Alert tone="info">Nothing has been served yet, so there is nothing to print.</Alert></div>;
  }

  // A bill and its paid receipt are different prints, so each is remembered on its own. The mark lives on this device only.
  const printKey = `staff.printed:${hotel.id}:${sessionId}:${bill.paid ? "paid" : "bill"}`;
  const duplicate = printedKeys[printKey] === true || store.read(printKey) !== null;

  const choose = (next: Paper) => { setPaper(next); store.write("staff.printPaper", next); };
  const print = () => {
    window.print(); // waits while the print dialog is open
    store.write(printKey, new Date().toISOString());
    setPrintedKeys((keys) => ({ ...keys, [printKey]: true }));
  };

  return (
    <div className="space-y-4">
      <style>{printCss(paper)}</style>
      <div className="space-y-3">
        {back}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label="Paper size" className="inline-flex rounded-xl border border-slate-300 bg-white p-1">
            {PAPERS.map((p) => (
              <button
                key={p.value}
                type="button"
                aria-pressed={paper === p.value}
                onClick={() => choose(p.value)}
                className={`min-h-9 rounded-lg px-3 text-sm font-semibold ${paper === p.value ? "bg-brand-800 text-white" : "text-slate-700 hover:bg-slate-100"}`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <Button onClick={print}><Printer className="size-4" aria-hidden /> {duplicate ? "Print another copy" : bill.paid ? "Print receipt" : "Print bill"}</Button>
        </div>
        <p className="text-xs text-slate-500">
          The print window opens with this paper size. Copies printed after the first are marked DUPLICATE (remembered on this device).
        </p>
      </div>
      <Sheet bill={bill} paper={paper} duplicate={duplicate} />
    </div>
  );
};
