import { ApiError, type BillingProfile } from "@qr/api";
import { Alert, Button, SelectField, TextField } from "@qr/ui";
import { useState, type FormEvent } from "react";
import { billingProfile } from "../api";
import { describeError, fieldError } from "../errors";
import {
    GST_STATES,
    fromProfile,
    stateMismatch,
    toPatch,
    validate,
    type BillingErrors,
    type BillingField,
    type BillingFormValues,
} from "./billingRules";

interface Props {
    hotelId: string;
    initial: BillingProfile;
    onSaved: (saved: BillingProfile) => void;
}

const FIELDS: BillingField[] = [
    "legalName", "gstin", "pan", "billingAddress", "state", "contactName", "contactEmail",
    "contactPhone", "bankName", "bankAccountHolder", "bankIfsc", "bankAccountLast4",
];

export const BillingProfileForm = ({ hotelId, initial, onSaved }: Props) => {
    const [values, setValues] = useState<BillingFormValues>(() => fromProfile(initial));
    const [local, setLocal] = useState<BillingErrors>({});
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<unknown>();
    const [saved, setSaved] = useState(false);

    const set = (field: BillingField) => (e: { target: { value: string } }) => {
        setValues((v) => ({ ...v, [field]: e.target.value }));
        setSaved(false);
    };
    const problem = (field: BillingField) => local[field] ?? fieldError(error, field);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setSaved(false);
        setError(undefined);
        const found = validate(values);
        setLocal(found);
        if (Object.keys(found).length > 0) return;

        setBusy(true);
        try {
            const result = await billingProfile.update(hotelId, toPatch(values));
            setValues(fromProfile(result));
            setSaved(true);
            onSaved(result);
        } catch (err) {
            setError(err);
        } finally {
            setBusy(false);
        }
    };

    const hasFieldError = error instanceof ApiError && error.status === 400 && FIELDS.some((f) => fieldError(error, f));
    const general = error !== undefined && !hasFieldError;
    const mismatch = stateMismatch(values.gstin, values.state);
    // A saved state that is not in the list stays selectable instead of silently disappearing.
    const stateNames = GST_STATES.map((s) => s.name);
    const stateOptions = values.state && !stateNames.includes(values.state) ? [values.state, ...stateNames] : stateNames;

    return (
        <form onSubmit={submit} noValidate className="space-y-6">
            {general && <Alert tone="error">{describeError(error)}</Alert>}
            {saved && <Alert tone="success">Billing details saved.</Alert>}

            <fieldset className="space-y-4">
                <legend className="mb-1 text-sm font-semibold text-stone-900">Business</legend>
                <div className="grid gap-4 sm:grid-cols-2">
                    <TextField className="sm:col-span-2" label="Legal business name" value={values.legalName}
                        onChange={set("legalName")} maxLength={150} error={problem("legalName")}
                        hint="As registered, not the restaurant's brand name." />
                    <TextField label="GSTIN" value={values.gstin} onChange={set("gstin")} maxLength={15}
                        autoCapitalize="characters" error={problem("gstin")} hint="Leave empty if not GST-registered." />
                    <TextField label="PAN" value={values.pan} onChange={set("pan")} maxLength={10}
                        autoCapitalize="characters" error={problem("pan")} />
                    <TextField className="sm:col-span-2" label="Billing address" value={values.billingAddress}
                        onChange={set("billingAddress")} maxLength={300} error={problem("billingAddress")} />
                    <SelectField className="sm:col-span-2" label="State" value={values.state} onChange={set("state")}
                        error={problem("state")} hint="Decides how GST is shown on invoices.">
                        <option value="">Select a state</option>
                        {stateOptions.map((name) => <option key={name} value={name}>{name}</option>)}
                    </SelectField>
                </div>
                {mismatch && <Alert tone="info">{mismatch}</Alert>}
            </fieldset>

            <fieldset className="space-y-4">
                <legend className="mb-1 text-sm font-semibold text-stone-900">Contact for invoices</legend>
                <div className="grid gap-4 sm:grid-cols-2">
                    <TextField label="Contact name" value={values.contactName} onChange={set("contactName")}
                        maxLength={120} error={problem("contactName")} />
                    <TextField label="Contact phone" type="tel" value={values.contactPhone} onChange={set("contactPhone")}
                        maxLength={30} error={problem("contactPhone")} />
                    <TextField className="sm:col-span-2" label="Contact email" type="email" value={values.contactEmail}
                        onChange={set("contactEmail")} maxLength={254} error={problem("contactEmail")} />
                </div>
            </fieldset>

            <fieldset className="space-y-4">
                <legend className="mb-1 text-sm font-semibold text-stone-900">Bank, for reference</legend>
                <p className="text-sm text-stone-600">
                    We keep only the last four digits of the account number. The details that receive payouts are
                    entered in the payout setup below.
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                    <TextField label="Bank name" value={values.bankName} onChange={set("bankName")}
                        maxLength={120} error={problem("bankName")} />
                    <TextField label="Account holder" value={values.bankAccountHolder} onChange={set("bankAccountHolder")}
                        maxLength={120} error={problem("bankAccountHolder")} />
                    <TextField label="IFSC" value={values.bankIfsc} onChange={set("bankIfsc")} maxLength={11}
                        autoCapitalize="characters" error={problem("bankIfsc")} />
                    <TextField label="Account number, last 4 digits" value={values.bankAccountLast4}
                        onChange={set("bankAccountLast4")} maxLength={4} inputMode="numeric"
                        error={problem("bankAccountLast4")} />
                </div>
            </fieldset>

            <Button type="submit" loading={busy} block>Save billing details</Button>
        </form>
    );
};
