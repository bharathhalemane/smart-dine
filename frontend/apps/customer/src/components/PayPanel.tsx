import { Banknote, CheckCircle2, CreditCard, Smartphone } from "lucide-react";
import { useState } from "react";
import { Alert, Button, Card, TextField, formatMoney, minorToInput, parseMoney } from "@qr/ui";
import type { CustomerBill, CustomerPaymentOptions } from "../api/customerApi";
import { usePayOnline } from "../payment/usePayOnline";

const MINIMUM_ONLINE_MINOR = 100; // the provider's smallest payment is 1.00

interface Props {
  bill: CustomerBill;
  options: CustomerPaymentOptions;
  onSettled: () => void;
  pollMs?: number;
  maxPolls?: number;
}

/** What the guest can do about the balance: pay online, open a UPI app, or pay staff at the table. */
export function PayPanel({ bill, options, onSettled, pollMs, maxPolls }: Props) {
  const { phase, pay, working } = usePayOnline({
    description: `Table ${bill.tableNumber}`,
    onSettled,
    ...(pollMs !== undefined && { pollMs }),
    ...(maxPolls !== undefined && { maxPolls }),
  });
  const [part, setPart] = useState(false);
  const [partText, setPartText] = useState("");
  const [partError, setPartError] = useState("");

  const due = Math.max(bill.balanceMinor, 0);
  const money = (minor: number) => formatMoney(minor, bill.currency);
  const online = options.methods.includes("ONLINE");
  const upi = options.methods.includes("UPI") && !!options.upiId;
  const counter = options.methods.includes("CASH") || options.methods.includes("CARD");

  if (phase.kind === "paid" || (due === 0 && bill.paidMinor > 0)) {
    return (
      <Card className="flex items-start gap-3 bg-brand-50">
        <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-brand-700" aria-hidden />
        <div>
          <h2 className="text-lg font-semibold">Paid. Thank you!</h2>
          <p className="text-sm text-stone-700">Your bill for Table {bill.tableNumber} is settled.</p>
        </div>
      </Card>
    );
  }
  if (due === 0) return null;

  const startPayment = () => {
    let amount = due;
    if (part) {
      const parsed = parseMoney(partText);
      if (parsed === null || parsed < MINIMUM_ONLINE_MINOR || parsed > due) {
        setPartError(`Enter an amount from ${money(MINIMUM_ONLINE_MINOR)} to ${money(due)}.`);
        return;
      }
      amount = parsed;
    }
    setPartError("");
    void pay(amount);
  };

  return (
    <Card className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Pay your bill</h2>
        <p className="text-sm text-stone-600">
          {options.paymentTiming === "BEFORE_FOOD"
            ? "This restaurant starts your food after payment."
            : "Pay now, or when you finish your meal."}
        </p>
      </div>

      {!bill.complete && (
        <Alert tone="info">Some orders are still being prepared, so the bill may grow. You can pay what is due now.</Alert>
      )}

      {phase.kind === "failed" && <Alert tone="error">{phase.message}</Alert>}
      {phase.kind === "review" && (
        <Alert tone="info">
          We received your payment, but the restaurant needs to check it. Please don't pay again. Ask the staff if you need help.
        </Alert>
      )}
      {phase.kind === "unconfirmed" && (
        <Alert tone="info">
          We haven't heard back from the bank yet. Please don't pay again. This page updates by itself when the payment arrives.
        </Alert>
      )}
      {phase.kind === "confirming" && <Alert tone="info">Confirming your payment. Please keep this page open.</Alert>}

      {online && (
        <section className="space-y-3">
          {options.partialPaymentsAllowed && (
            <div>
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-brand-600"
                  checked={part}
                  onChange={(e) => {
                    setPart(e.target.checked);
                    setPartText(e.target.checked ? minorToInput(due) : "");
                    setPartError("");
                  }}
                />
                Pay only part of the bill
              </label>
              {part && (
                <TextField
                  label="Amount to pay now"
                  inputMode="decimal"
                  value={partText}
                  onChange={(e) => setPartText(e.target.value)}
                  error={partError}
                />
              )}
            </div>
          )}
          <Button block loading={working} onClick={startPayment}>
            <CreditCard className="size-5" aria-hidden />
            {working ? "Please wait…" : part ? "Pay this amount online" : `Pay ${money(due)} online`}
          </Button>
          <p className="text-xs text-stone-500">Cards, UPI and netbanking through Razorpay.</p>
        </section>
      )}

      {upi && (
        <section className="space-y-2 border-t border-stone-100 pt-3">
          <h3 className="flex items-center gap-2 font-medium">
            <Smartphone className="size-4" aria-hidden /> Pay by UPI directly to the restaurant
          </h3>
          {options.upiLink && (
            <a
              href={options.upiLink}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-white px-4 py-2 font-semibold text-stone-900 shadow-sm ring-1 ring-inset ring-stone-300 hover:bg-stone-50 sm:w-auto"
            >
              Open my UPI app
            </a>
          )}
          <p className="text-sm text-stone-600">
            UPI ID: <span className="font-medium text-stone-900">{options.upiId}</span>
            {options.payeeName && ` (${options.payeeName})`}
          </p>
          <p className="text-xs text-stone-500">After paying, tell the staff. They mark the bill as paid.</p>
        </section>
      )}

      {counter && (
        <section className="flex items-start gap-2 border-t border-stone-100 pt-3 text-sm text-stone-700">
          <Banknote className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>
            Prefer cash{options.methods.includes("CARD") ? " or card" : ""}? Ask your waiter and they will take the payment
            at the table.
          </p>
        </section>
      )}

      {!online && !upi && !counter && (
        <p className="text-sm text-stone-600">Please ask the staff how to pay.</p>
      )}
    </Card>
  );
}
