import { mergeBillLines } from "@qr/api";
import type { CustomerBill } from "../api/customerApi";
import { formatMoney } from "@qr/ui";

function Row({ label, value, note, strong }: { label: string; value: string; note?: string; strong?: boolean }) {
  return (
    <div className={strong ? "flex items-baseline justify-between gap-3 text-base font-semibold" : "flex items-baseline justify-between gap-3 text-sm"}>
      <dt className="text-stone-700">
        {label}
        {note && <span className="block text-xs font-normal text-stone-500">{note}</span>}
      </dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

/** The itemised bill. The platform fee is its own line, never mixed into the food or the restaurant's tax. */
export function BillSummary({ bill }: { bill: CustomerBill }) {
  const money = (minor: number) => formatMoney(minor, bill.currency);
  const items = mergeBillLines(bill.lines.filter((line) => line.type !== "PLATFORM_FEE"));

  return (
    <div className="space-y-4">
      <ul className="divide-y divide-stone-100">
        {items.map((line, index) => (
          <li key={`${line.orderId ?? "x"}-${index}`} className="flex items-start justify-between gap-3 py-2 text-sm">
            <div className="min-w-0">
              <p className="font-medium text-stone-900">
                {line.quantity} × {line.itemName}
                {line.variantName && <span className="font-normal text-stone-600"> · {line.variantName}</span>}
              </p>
              {line.options && line.options.length > 0 && (
                <p className="text-xs text-stone-500">{line.options.join(", ")}</p>
              )}
              {line.customerLabel && bill.guests.length > 1 && (
                <p className="text-xs text-stone-500">{line.customerLabel}</p>
              )}
            </div>
            <span className="shrink-0 tabular-nums">{money(line.lineTotalMinor)}</span>
          </li>
        ))}
        {items.length === 0 && <li className="py-3 text-sm text-stone-600">Nothing has been ordered yet.</li>}
      </ul>

      <dl className="space-y-1.5 border-t border-stone-200 pt-3">
        <Row label="Subtotal" value={money(bill.subtotalMinor)} />
        {bill.discountMinor > 0 && <Row label="Discount" value={`-${money(bill.discountMinor)}`} />}
        {bill.serviceChargeMinor > 0 && <Row label="Service charge" value={money(bill.serviceChargeMinor)} />}
        {bill.taxMinor > 0 && (
          <Row
            label={bill.taxName ?? "Tax"}
            value={money(bill.taxMinor)}
            {...(bill.taxInclusive && { note: "Already included in the prices" })}
          />
        )}
        {bill.platformFeeMinor > 0 && (
          <Row label="Platform fee" value={money(bill.platformFeeMinor)} note="Includes GST. Charged once per bill." />
        )}
        <div className="border-t border-stone-200 pt-2">
          <Row strong label="Total" value={money(bill.totalMinor)} />
        </div>
        {bill.paidMinor > 0 && <Row label="Paid so far" value={`-${money(bill.paidMinor)}`} />}
        <Row strong label="Balance due" value={money(Math.max(bill.balanceMinor, 0))} />
      </dl>
    </div>
  );
}
