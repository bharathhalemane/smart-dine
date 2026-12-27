import { Minus, Plus } from "lucide-react";
import { Alert, Button, cn, formatMoney } from "@qr/ui";
import type { CartLine } from "../api/customerApi";

export interface CartEntry {
  key: string;
  name: string;
  choices: string[];
  line: CartLine;
}

type Source = "PLATFORM_PAID" | "DIRECT";

const SOURCES: { value: Source; title: string; hint: string }[] = [
  { value: "PLATFORM_PAID", title: "Pay online", hint: "Card, UPI or netbanking in this app, from the Bill page." },
  { value: "DIRECT", title: "Pay the restaurant", hint: "Cash or UPI at the table. The staff record it." },
];

/** The contents of the cart sheet: items, how the guest will pay, and the order button. */
export function CartPanel({
  entries,
  totalMinor,
  pricingError,
  currency,
  paymentSource,
  onPaymentSourceChange,
  onQuantityChange,
  onRetryPrice,
  onPlaceOrder,
  busy,
  error,
}: {
  entries: CartEntry[];
  totalMinor: number | undefined;
  pricingError: string;
  currency: string;
  paymentSource: Source;
  onPaymentSourceChange: (source: Source) => void;
  onQuantityChange: (key: string, quantity: number) => void;
  onRetryPrice: () => void;
  onPlaceOrder: () => void;
  busy: boolean;
  error?: string;
}) {
  const totalQuantity = entries.reduce((sum, entry) => sum + entry.line.quantity, 0);
  const money = (minor: number) => formatMoney(minor, currency);

  if (entries.length === 0) return <p className="text-sm text-stone-600">Your cart is empty.</p>;

  return (
    <div className="space-y-5">
      {error && <Alert tone="error">{error}</Alert>}

      <ul className="divide-y divide-stone-100">
        {entries.map((entry) => (
          <li key={entry.key} className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="font-medium text-stone-900">{entry.name}</p>
              {entry.choices.length > 0 && <p className="text-sm text-stone-600">{entry.choices.join(", ")}</p>}
            </div>
            <div className="flex items-center rounded-xl bg-white ring-1 ring-brand-300">
              <button
                type="button"
                aria-label={`Remove one ${entry.name}`}
                disabled={busy}
                onClick={() => onQuantityChange(entry.key, entry.line.quantity - 1)}
                className="inline-flex size-10 items-center justify-center text-brand-800 disabled:opacity-50"
              >
                <Minus className="size-4" aria-hidden />
              </button>
              <span className="min-w-6 text-center font-bold text-brand-900">{entry.line.quantity}</span>
              <button
                type="button"
                aria-label={`Add one more ${entry.name}`}
                disabled={busy || entry.line.quantity >= 20 || totalQuantity >= 100 || totalMinor === undefined}
                onClick={() => onQuantityChange(entry.key, entry.line.quantity + 1)}
                className="inline-flex size-10 items-center justify-center text-brand-800 disabled:opacity-50"
              >
                <Plus className="size-4" aria-hidden />
              </button>
            </div>
          </li>
        ))}
      </ul>

      <fieldset className="space-y-2">
        <legend className="mb-1 font-semibold">How will you pay?</legend>
        {SOURCES.map((source) => (
          <label
            key={source.value}
            className={cn(
              "flex min-h-14 cursor-pointer items-start gap-3 rounded-xl p-3 ring-1 ring-inset",
              paymentSource === source.value ? "bg-brand-50 ring-brand-400" : "ring-stone-200",
            )}
          >
            <input
              type="radio"
              name="paymentSource"
              className="mt-1 size-4 accent-brand-600"
              checked={paymentSource === source.value}
              onChange={() => onPaymentSourceChange(source.value)}
            />
            <span>
              <span className="block font-medium">{source.title}</span>
              <span className="block text-sm text-stone-600">{source.hint}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <div>
        <p role={pricingError ? "alert" : undefined} className="flex items-baseline justify-between gap-3 font-semibold">
          {pricingError ? (
            <span className="text-red-800">{pricingError}</span>
          ) : (
            <>
              <span>Food subtotal</span>
              <span className="tabular-nums">{totalMinor === undefined ? "Calculating…" : money(totalMinor)}</span>
            </>
          )}
        </p>
        {!pricingError && <p className="mt-1 text-xs text-stone-500">Taxes and the platform fee are added on your bill.</p>}
        {pricingError && (
          <Button variant="secondary" disabled={busy} onClick={onRetryPrice} className="mt-2">
            Retry total
          </Button>
        )}
      </div>

      <Button block loading={busy} disabled={busy || totalMinor === undefined || Boolean(pricingError)} onClick={onPlaceOrder}>
        Place order
      </Button>
    </div>
  );
}
