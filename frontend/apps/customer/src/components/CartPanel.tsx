import { Button, Card } from "@qr/ui";
import type { CartLine } from "../api/customerApi";

export interface CartEntry {
  key: string;
  name: string;
  choices: string[];
  line: CartLine;
}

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
}: {
  entries: CartEntry[];
  totalMinor: number | undefined;
  pricingError: string;
  currency: string;
  paymentSource: "PLATFORM_PAID" | "DIRECT";
  onPaymentSourceChange: (source: "PLATFORM_PAID" | "DIRECT") => void;
  onQuantityChange: (key: string, quantity: number) => void;
  onRetryPrice: () => void;
  onPlaceOrder: () => void;
  busy: boolean;
}) {
  const totalQuantity = entries.reduce(
    (sum, entry) => sum + entry.line.quantity,
    0,
  );

  const formatMoney = (minor: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(minor / 100);

  return (
    <Card className="space-y-3">
      <h2 className="text-lg font-semibold">Your order</h2>

      {entries.length === 0 ? (
        <p className="text-sm text-stone-600">Your cart is empty.</p>
      ) : (
        entries.map((entry) => (
          <div
            key={entry.key}
            className="flex items-center justify-between gap-3 border-t pt-2"
          >
            <div>
              <p>{entry.name}</p>
              {entry.choices.length > 0 && (
                <p className="text-sm text-stone-600">
                  {entry.choices.join(", ")}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() =>
                  onQuantityChange(entry.key, entry.line.quantity - 1)
                }
              >
                −
              </Button>

              <span>{entry.line.quantity}</span>

              <Button
                variant="secondary"
                disabled={
                  busy ||
                  entry.line.quantity >= 20 ||
                  totalQuantity >= 100 ||
                  totalMinor === undefined
                }
                onClick={() =>
                  onQuantityChange(entry.key, entry.line.quantity + 1)
                }
              >
                +
              </Button>
            </div>
          </div>
        ))
      )}

      <fieldset className="space-y-2 border-t pt-3">
        <legend className="font-medium">Payment source</legend>

        <label className="mr-4">
          <input
            type="radio"
            name="paymentSource"
            checked={paymentSource === "PLATFORM_PAID"}
            onChange={() => onPaymentSourceChange("PLATFORM_PAID")}
          />{" "}
          Platform
        </label>

        <label>
          <input
            type="radio"
            name="paymentSource"
            checked={paymentSource === "DIRECT"}
            onChange={() => onPaymentSourceChange("DIRECT")}
          />{" "}
          Restaurant
        </label>
      </fieldset>

      {entries.length > 0 && (
        <div>
          <p role={pricingError ? "alert" : undefined}>
            {pricingError ||
              (totalMinor === undefined
                ? "Calculating total…"
                : `Food subtotal: ${formatMoney(totalMinor)}`)}
          </p>

          {pricingError && (
            <Button
              variant="secondary"
              disabled={busy}
              onClick={onRetryPrice}
            >
              Retry total
            </Button>
          )}
        </div>
      )}

      <Button
        loading={busy}
        disabled={
          busy ||
          entries.length === 0 ||
          totalMinor === undefined ||
          Boolean(pricingError)
        }
        onClick={onPlaceOrder}
      >
        Place order
      </Button>
    </Card>
  );
}