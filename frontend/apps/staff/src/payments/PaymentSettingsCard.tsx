import { ApiError, type HotelPaymentSettings, type PaymentMethod, type PaymentTiming } from "@qr/api";
import { Alert, Button, Card, Switch, TextField, cn } from "@qr/ui";
import { useState, type FormEvent } from "react";
import { paymentSettings } from "../api";
import { describeError, fieldError } from "../errors";
import { useLoad } from "../hooks/useLoad";
import {
    METHOD_ORDER, fromSettings, toInput, toggleMethod, validate,
    type PaymentErrors, type PaymentFormValues,
} from "./paymentRules";

const METHODS: Record<PaymentMethod, { title: string; body: string }> = {
    CASH: { title: "Cash", body: "Staff record cash taken at the table or counter." },
    UPI: { title: "UPI to your account", body: "Guests pay your UPI id and staff confirm it." },
    CARD: { title: "Card machine", body: "Staff record card payments taken on your own machine." },
    ONLINE: { title: "Pay online", body: "Guests pay on their phone through Razorpay. It shows only once your payout account is active." },
};

const TIMINGS: { value: PaymentTiming; title: string; body: string }[] = [
    { value: "AFTER_MEAL", title: "After the meal", body: "Food is cooked as soon as it is ordered. Guests pay at the end." },
    { value: "BEFORE_FOOD", title: "Before the food is made", body: "An order waits until it is paid, then goes to the kitchen." },
];

const FIELDS = ["enabledMethods", "upiId", "payeeName"] as const;

const Form = ({ hotelId, initial }: { hotelId: string; initial: HotelPaymentSettings }) => {
    const [values, setValues] = useState<PaymentFormValues>(() => fromSettings(initial));
    const [local, setLocal] = useState<PaymentErrors>({});
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<unknown>();
    const [saved, setSaved] = useState(false);

    const change = (patch: Partial<PaymentFormValues>) => {
        setValues((v) => ({ ...v, ...patch }));
        setSaved(false);
    };
    const serverField = (field: (typeof FIELDS)[number]) => fieldError(error, field);
    const hasFieldError = error instanceof ApiError && error.status === 400 && FIELDS.some((f) => serverField(f));

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setSaved(false);
        setError(undefined);
        const found = validate(values);
        setLocal(found);
        if (Object.keys(found).length > 0) return;

        setBusy(true);
        try {
            const result = await paymentSettings.update(hotelId, toInput(values));
            setValues(fromSettings(result));
            setSaved(true);
        } catch (err) {
            setError(err);
        } finally {
            setBusy(false);
        }
    };

    return (
        <form onSubmit={submit} noValidate className="space-y-6">
            {error !== undefined && !hasFieldError && <Alert tone="error">{describeError(error)}</Alert>}
            {saved && <Alert tone="success">Payment settings saved.</Alert>}

            <fieldset className="space-y-1">
                <legend className="mb-1 text-sm font-semibold text-stone-900">Ways guests can pay</legend>
                {(local.methods ?? serverField("enabledMethods")) && (
                    <p role="alert" className="text-sm text-red-700">{local.methods ?? serverField("enabledMethods")}</p>
                )}
                <ul className="divide-y divide-stone-100">
                    {METHOD_ORDER.map((method) => (
                        <li key={method} className="flex items-center justify-between gap-4 py-2.5">
                            <div className="min-w-0">
                                <p className="font-medium text-stone-900">{METHODS[method].title}</p>
                                <p className="text-sm text-stone-600">{METHODS[method].body}</p>
                            </div>
                            <Switch
                                label={METHODS[method].title}
                                checked={values.methods.includes(method)}
                                onChange={(on) => change({ methods: toggleMethod(values.methods, method, on) })}
                            />
                        </li>
                    ))}
                </ul>
            </fieldset>

            {values.methods.includes("UPI") && (
                <fieldset className="grid gap-4 sm:grid-cols-2">
                    <legend className="sr-only">UPI details</legend>
                    <TextField label="UPI id" value={values.upiId} onChange={(e) => change({ upiId: e.target.value })}
                        maxLength={100} autoCapitalize="none" error={local.upiId ?? serverField("upiId")}
                        hint="For example spicegarden@okbank." />
                    <TextField label="Name the UPI id is registered under" value={values.payeeName}
                        onChange={(e) => change({ payeeName: e.target.value })} maxLength={60}
                        error={local.payeeName ?? serverField("payeeName")} />
                </fieldset>
            )}

            <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                    <p className="font-medium text-stone-900">Part payments</p>
                    <p className="text-sm text-stone-600">Let a guest pay part of the bill now and the rest later.</p>
                </div>
                <Switch label="Allow part payments" checked={values.partialPaymentsAllowed}
                    onChange={(on) => change({ partialPaymentsAllowed: on })} />
            </div>

            <fieldset className="space-y-2">
                <legend className="mb-1 text-sm font-semibold text-stone-900">When guests pay</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                    {TIMINGS.map((t) => (
                        <label key={t.value} className={cn(
                            "flex cursor-pointer gap-3 rounded-xl border p-3.5 transition duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand-600",
                            values.paymentTiming === t.value ? "border-brand-600 bg-brand-50" : "border-stone-300 bg-white hover:border-stone-400",
                        )}>
                            <input type="radio" name="paymentTiming" className="mt-1 size-4 accent-brand-600"
                                checked={values.paymentTiming === t.value} onChange={() => change({ paymentTiming: t.value })} />
                            <span>
                                <span className="block font-medium text-stone-900">{t.title}</span>
                                <span className="block text-sm text-stone-600">{t.body}</span>
                            </span>
                        </label>
                    ))}
                </div>
            </fieldset>

            <Button type="submit" loading={busy}>Save payment settings</Button>
        </form>
    );
};

/** Settings > Payments: how this restaurant takes payment. Owner only, like the other settings pages. */
export const PaymentSettingsCard = ({ hotelId }: { hotelId: string }) => {
    const loaded = useLoad(() => paymentSettings.get(hotelId), `payment-settings:${hotelId}`);

    return (
        <Card className="space-y-4">
            <div>
                <h2 className="text-lg font-semibold">Payments</h2>
                <p className="mt-1 text-sm text-stone-600">Choose how guests at your tables can pay their bill.</p>
            </div>
            {loaded.loading && <p role="status" className="text-sm text-stone-600">Loading payment settings...</p>}
            {loaded.error !== undefined && (
                <Alert tone="error">
                    {describeError(loaded.error)}
                    <button type="button" className="ml-2 underline" onClick={loaded.reload}>Try again</button>
                </Alert>
            )}
            {loaded.data && <Form hotelId={hotelId} initial={loaded.data} />}
        </Card>
    );
};
