import { newIdempotencyKey, type PaymentMethod, type RecordPaymentInput } from "@qr/api";
import { Alert, Button, minorToInput, parseMoney, SelectField, TextField } from "@qr/ui";
import {useRef, useState} from "react";
import {floor} from "../api";
import {describeError, fieldError } from "../errors";

const METHODS: { value: PaymentMethod; label: string }[] = [
    { value: "CASH", label: "Cash" },
    { value: "UPI", label: "UPI" },
    { value: "CARD", label: "Card" },
];

export const PaymentForm = ({ hotelId, sessionId, balanceMinor, onRecorded }: { hotelId: string; sessionId: string; balanceMinor: number; onRecorded: () => void; }) => {
    const [method, setMethod] = useState<PaymentMethod>("CASH");
    const [amount, setAmount] = useState(minorToInput(balanceMinor));
    const [reference, setReference] = useState("");
    const [error, setError] = useState<unknown>();
    const [problem, setProblem] = useState<string>();
    const [busy, setBusy] = useState(false);

    const key = useRef<{ signature: String; value: string } | null>(null);

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        setError(undefined);
        setProblem(undefined);
        const minor = parseMoney(amount);
        if (minor === null || minor <= 0) {
            setProblem("Enter an amount like 250 or 250.50.");
            return;
        }
        const input: RecordPaymentInput = { method, amountMinor: minor, ...(reference.trim() && { reference: reference.trim() }) };
        const signature = JSON.stringify(input);
        if (key.current?.signature !== signature) key.current = {
            signature,
            value: newIdempotencyKey()
        };
        const idempotencyKey = key.current.value;
        setBusy(true);
        try {
            await floor.recordPayment(hotelId, sessionId, input, idempotencyKey);
            key.current = null;
            onRecorded();
        } catch (err) {
            setError(err);
        } finally {
            setBusy(false);
        }

    }
    return (
        <form onSubmit={(e) => void submit(e)} className="space-y-3" noValidate>
            <h2 className="text-lg font-bold">Take payment</h2>
            <div className="grid gap-3 sm:grid-cols-2">
                <SelectField label="Paid by" value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
                    {METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                </SelectField>
                <TextField
                    label="Amount received (₹)"
                    inputMode="decimal"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    error={problem ?? fieldError(error, "amountMinor")} />
            </div>
            {method !== "CASH" && (
                <TextField
                    label="Reference (optional)"
                    hint="UPI transaction id or card approval code"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)} maxLength={64}
                />
            )}
            {error !== undefined && !fieldError(error, "amountMinor") &&
                <Alert tone="error">{describeError(error)}</Alert>}
            <Button type="submit" loading={busy} block>Record payment</Button>
        </form>
    );
};