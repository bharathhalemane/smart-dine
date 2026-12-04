import type { DiningTable } from "@qr/api";
import { Alert, Button, TextField } from "@qr/ui";
import { useState, type FormEvent } from "react";
import { describeError, fieldError } from "../errors";

interface TableFormValues{
    number: string;
    capacity: number;
    section: string;
}

interface Props  {
    initial?: DiningTable;
    submitLabel: string;
    onSubmit: (values: TableFormValues) => Promise<void>;
    onCancel?: () => void;
}
export const TableForm = ({ initial, submitLabel, onSubmit, onCancel }: Props) => {
    const [number, setNumber] = useState(initial?.number ?? "");
    const [capacity, setCapacity] = useState(String(initial?.capacity ?? 4));
    const [section, setSection] = useState(initial?.section ?? "");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<unknown>();

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setError(undefined);
        try {
            await onSubmit({ number: number.trim(), capacity: Number(capacity), section: section.trim() });
            if (!initial) {
                setNumber("");
                setSection("");
            }
        } catch (err) {
            setError(err);
        }finally{
            setBusy(false);
        }
    }

    const numberError = fieldError(error, "number");
    const capacityError = fieldError(error, "capacity");
    const sectionError = fieldError(error, "section");
    const general = error !== undefined && !numberError && !capacityError && !sectionError;
    const valid = number.trim() !== "" && Number(capacity) >= 1 && Number(capacity) <= 50;

    return (
        <form onSubmit={submit} className="space-y-4" noValidate>
            {general && <Alert tone="error">{describeError(error)}</Alert>}
            <div className="grid gap-4 sm:grid-cols-3">
                <TextField
                    label="Table number"
                    value={number}
                    onChange={(e) => setNumber(e.target.value)}
                    maxLength={20}
                    hint="For example 7 or T-12"
                    error={numberError}
                    required
                />
                <TextField
                    label="Seats"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={50}
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    error={capacityError}
                    required
                />
                <TextField 
                    label="Section (optional)"
                    value={section}
                    onChange={(e) => setSection(e.target.value)}
                    maxLength={50}
                    hint="For example Patio"
                    error={sectionError}
                />
            </div>
            <div className="flex gap-2">
                <Button type="submit" disabled={busy || !valid}>{busy ? "Saving..." : submitLabel}</Button>
                {onCancel && <Button variant="secondary" onClick={onCancel}>Cancel</Button>}
            </div>
        </form>
    );
}