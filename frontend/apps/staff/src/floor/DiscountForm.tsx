import type { AddDiscountInput, DiscountType } from "@qr/api";
import { Alert, Button, parseMoney, SelectField, TextField } from "@qr/ui";
import { useState } from "react";
import { floor } from "../api";
import { describeError, fieldError } from "../errors";

/** The value typed for a percentage discount, as basis points (10 -> 1000), or null when it is not valid. */
export const percentToBps = (text: string): number | null => {
  const match = /^(\d{1,3})(?:\.(\d{1,2}))?$/.exec(text.trim());
  if (!match) return null;
  const bps = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return bps > 0 && bps <= 10_000 ? bps : null;
};

/** Takes something off the bill. A reason is always asked for, because it is kept on the record. */
export const DiscountForm = ({ hotelId, sessionId, onAdded }: { hotelId: string; sessionId: string; onAdded: () => void }) => {
  const [type, setType] = useState<DiscountType>("PERCENT");
  const [value, setValue] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<unknown>();
  const [problem, setProblem] = useState<{ value?: string; reason?: string }>({});
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(undefined);
    const amount = type === "PERCENT" ? percentToBps(value) : parseMoney(value);
    const next: { value?: string; reason?: string } = {};
    if (amount === null || amount <= 0) next.value = type === "PERCENT" ? "Enter a percentage from 0.01 to 100." : "Enter an amount like 100 or 100.50.";
    if (reason.trim().length < 3) next.reason = "Say why, in at least 3 letters.";
    setProblem(next);
    if (next.value || next.reason || amount === null) return;
    const input: AddDiscountInput = { type, value: amount, reason: reason.trim() };
    setBusy(true);
    try {
      await floor.addDiscount(hotelId, sessionId, input);
      setValue(""); setReason("");
      onAdded();
    } catch (err) { setError(err); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-3" noValidate>
      <h2 className="text-lg font-bold">Add a discount</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <SelectField label="Discount type" value={type} onChange={(e) => { setType(e.target.value as DiscountType); setValue(""); }}>
          <option value="PERCENT">Percentage (%)</option>
          <option value="FLAT">Fixed amount (₹)</option>
        </SelectField>
        <TextField label={type === "PERCENT" ? "Percentage" : "Amount (₹)"} inputMode="decimal" value={value}
          onChange={(e) => setValue(e.target.value)} error={problem.value ?? fieldError(error, "value")} />
      </div>
      <TextField label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200}
        error={problem.reason ?? fieldError(error, "reason")} />
      {error !== undefined && !fieldError(error, "value") && !fieldError(error, "reason") && (
        <Alert tone="error">{describeError(error)}</Alert>
      )}
      <Button type="submit" variant="secondary" loading={busy} block>Add discount</Button>
    </form>
  );
};
