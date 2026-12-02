import { ApiError, type Hotel } from "@qr/api";
import { Alert, Button, SelectField, TextField } from "@qr/ui";
import { useState, type FormEvent } from "react";
import { describeError, fieldError } from "../errors";
import { timezoneOptions } from "./timezones";

export interface HotelFormValues {
    name: string;
    address: string;
    timezone: string;
}

interface Props {
    initial?: Hotel;
    submitLabel: string;
    onSubmit: (values: HotelFormValues) => Promise<void>;
    extra?: (error: unknown) => React.ReactNode;
}

export const HotelForm = ({ initial, submitLabel, onSubmit, extra }: Props) => {
    const [name, setName] = useState(initial?.name ?? "");
    const [address, setAddress] = useState(initial?.address ?? "");
    const [timezone, setTimezone] = useState(initial?.timezone ?? "Asia/Kolkata");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<unknown>();
    const [saved, setSaved] = useState(false);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setError(undefined);
        setSaved(false);
        try {
            await onSubmit({ name: name.trim(), address: address.trim(), timezone });
            setSaved(true);
        } catch (err) {
            setError(err);
        } finally {
            setBusy(false);
        }
    }

    const nameError = fieldError(error, "name");
    const addressError = fieldError(error, "address");
    const zoneError = fieldError(error, "timezone");
    const general = error && !(error instanceof ApiError && error.status === 400 && (nameError || addressError || zoneError));

    return (
        <form onSubmit={submit} className="space-y-4" noValidate>
            {general ? extra?.(error) ?? <Alert tone="error">{describeError(error)}</Alert> : null}
            {saved && <Alert tone="success">Saved.</Alert>}
            <TextField label="Hotel name" value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={100}
                required
                error={nameError}
            />
            <TextField
                label="Address" value={address}
                onChange={(e) => setAddress(e.target.value)}
                maxLength={300}
                error={addressError}
            />
            <SelectField
                label="Time zone"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                error={zoneError}
                hint="Used for opening a new day's bills and the daily summary email."
            >
                {timezoneOptions(initial?.timezone).map((z) => (
                    <option key={z} value={z}>{z}</option>
                ))}
            </SelectField>
            <Button type="submit" disabled={busy || name.trim() === ""} block>
                {busy ? "Saving..." : submitLabel}
            </Button>
        </form>
    );
}