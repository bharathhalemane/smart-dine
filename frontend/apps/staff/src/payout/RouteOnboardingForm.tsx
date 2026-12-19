import { useState, type FormEvent } from "react";
import type {
    RouteAddressInput,
    StartRouteOnboardingInput,
} from "@qr/api";
import { Alert, Button, SelectField, TextField } from "@qr/ui";
import { RouteAddressFields } from "./RouteAddressFields";

interface OwnerForm {
    name: string;
    email: string;
    phone: string;
    pan: string;
    ownershipPercent: string;
    residentialAddress: RouteAddressInput;
    director: boolean;
    executive: boolean;
}

interface FormValues {
    email: string;
    phone: string;
    legalBusinessName: string;
    businessType: string;
    category: string;
    subcategory: string;
    registeredAddress: RouteAddressInput;
    businessPan: string;
    gstin: string;
    owner: OwnerForm;
    settlementAccount: {
        beneficiaryName: string;
        accountNumber: string;
        ifscCode: string;
    };
}

interface RouteOnboardingFormProps {
    loading: boolean;
    submitLabel: string;
    onSubmit: (input: StartRouteOnboardingInput) => Promise<void>;
}

const emptyAddress = (): RouteAddressInput => ({
    street1: "",
    street2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "IN",
});

const businessTypes = [
    ["individual", "Individual"],
    ["proprietorship", "Proprietorship"],
    ["partnership", "Partnership"],
    ["llp", "LLP"],
    ["private_limited", "Private limited"],
    ["public_limited", "Public limited"],
    ["trust", "Trust"],
    ["society", "Society"],
    ["ngo", "NGO"],
    ["not_yet_registered", "Not yet registered"],
    ["educational_institutes", "Educational institution"],
    ["other", "Other"],
] as const;

export function RouteOnboardingForm({
    loading,
    submitLabel,
    onSubmit,
}: RouteOnboardingFormProps) {
    const [termsAccepted, setTermsAccepted] = useState(false);
    const [formError, setFormError] = useState("");

    const [values, setValues] = useState<FormValues>(() => ({
        email: "",
        phone: "",
        legalBusinessName: "",
        businessType: "",
        category: "food",
        subcategory: "restaurant",
        registeredAddress: emptyAddress(),
        businessPan: "",
        gstin: "",
        owner: {
            name: "",
            email: "",
            phone: "",
            pan: "",
            ownershipPercent: "100",
            residentialAddress: emptyAddress(),
            director: false,
            executive: false,
        },
        settlementAccount: {
            beneficiaryName: "",
            accountNumber: "",
            ifscCode: "",
        },
    }));

    const update = <K extends keyof FormValues,>(
        field: K,
        value: FormValues[K],
    ) => {
        setValues((current) => ({ ...current, [field]: value }));
    };

    const updateOwner = (change: Partial<OwnerForm>) => {
        setValues((current) => ({
            ...current,
            owner: { ...current.owner, ...change },
        }));
    };

    const updateSettlement = (
        change: Partial<FormValues["settlementAccount"]>,
    ) => {
        setValues((current) => ({
            ...current,
            settlementAccount: {
                ...current.settlementAccount,
                ...change,
            },
        }));
    };

    const submit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setFormError("");

        const ownershipPercent = Number(values.owner.ownershipPercent);
        if (
            !Number.isFinite(ownershipPercent) ||
            ownershipPercent < 0.01 ||
            ownershipPercent > 100
        ) {
            setFormError("Enter an ownership percentage between 0.01 and 100.");
            return;
        }

        const input: StartRouteOnboardingInput = {
            email: values.email.trim(),
            phone: values.phone.trim(),
            legalBusinessName: values.legalBusinessName.trim(),
            businessType: values.businessType,
            category: values.category.trim(),
            subcategory: values.subcategory.trim(),
            registeredAddress: values.registeredAddress,
            businessPan: values.businessPan.trim() || undefined,
            gstin: values.gstin.trim() || undefined,
            owner: {
                ...values.owner,
                name: values.owner.name.trim(),
                email: values.owner.email.trim(),
                phone: values.owner.phone.trim(),
                pan: values.owner.pan.trim().toUpperCase(),
                ownershipPercent,
            },
            settlementAccount: {
                beneficiaryName: values.settlementAccount.beneficiaryName.trim(),
                accountNumber: values.settlementAccount.accountNumber.trim(),
                ifscCode: values.settlementAccount.ifscCode.trim().toUpperCase(),
            },
            routeTermsAccepted: true,
        };

        await onSubmit(input);
    };

    return (
        <form className="space-y-6" onSubmit={submit}>
            <section className="space-y-3">
                <h3 className="font-semibold text-stone-900">Restaurant details</h3>

                <TextField
                    label="Legal business name"
                    value={values.legalBusinessName}
                    onChange={(event) =>
                        update("legalBusinessName", event.target.value)
                    }
                    required
                    minLength={4}
                    maxLength={200}
                    autoComplete="organization"
                />

                <div className="grid gap-3 sm:grid-cols-2">
                    <TextField
                        label="Business email"
                        type="email"
                        value={values.email}
                        onChange={(event) => update("email", event.target.value)}
                        required
                        maxLength={132}
                        autoComplete="email"
                    />
                    <TextField
                        label="Business phone"
                        type="tel"
                        value={values.phone}
                        onChange={(event) => update("phone", event.target.value)}
                        required
                        pattern="(?:\+?91[\s-]?)?[6-9][0-9]{9}"
                        autoComplete="tel"
                    />
                </div>

                <SelectField
                    label="Legal business type"
                    value={values.businessType}
                    onChange={(event) =>
                        update("businessType", event.target.value)
                    }
                    required
                    hint="Choose the restaurant's registered legal form."
                >
                    <option value="">Choose a business type</option>
                    {businessTypes.map(([value, label]) => (
                        <option key={value} value={value}>
                            {label}
                        </option>
                    ))}
                </SelectField>

                <div className="grid gap-3 sm:grid-cols-2">
                    <TextField
                        label="Razorpay business category"
                        value={values.category}
                        onChange={(event) => update("category", event.target.value)}
                        required
                        hint="Restaurant default: food"
                    />
                    <TextField
                        label="Razorpay business subcategory"
                        value={values.subcategory}
                        onChange={(event) =>
                            update("subcategory", event.target.value)
                        }
                        required
                        hint="Restaurant default: restaurant"
                    />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                    <TextField
                        label="Business PAN (if applicable)"
                        value={values.businessPan}
                        onChange={(event) =>
                            update("businessPan", event.target.value.toUpperCase())
                        }
                        maxLength={10}
                        autoCapitalize="characters"
                    />
                    <TextField
                        label="GSTIN (if applicable)"
                        value={values.gstin}
                        onChange={(event) =>
                            update("gstin", event.target.value.toUpperCase())
                        }
                        maxLength={15}
                        autoCapitalize="characters"
                    />
                </div>
            </section>

            <RouteAddressFields
                title="Registered business address"
                value={values.registeredAddress}
                onChange={(address) => update("registeredAddress", address)}
            />

            <section className="space-y-3">
                <h3 className="font-semibold text-stone-900">Owner details</h3>

                <TextField
                    label="Owner or authorized stakeholder name"
                    value={values.owner.name}
                    onChange={(event) => updateOwner({ name: event.target.value })}
                    required
                    maxLength={255}
                    autoComplete="name"
                />

                <div className="grid gap-3 sm:grid-cols-2">
                    <TextField
                        label="Owner email"
                        type="email"
                        value={values.owner.email}
                        onChange={(event) =>
                            updateOwner({ email: event.target.value })
                        }
                        required
                        maxLength={132}
                        autoComplete="email"
                    />
                    <TextField
                        label="Owner phone"
                        type="tel"
                        value={values.owner.phone}
                        onChange={(event) =>
                            updateOwner({ phone: event.target.value })
                        }
                        required
                        pattern="(?:\+?91[\s-]?)?[6-9][0-9]{9}"
                        autoComplete="tel"
                    />
                    <TextField
                        label="Owner PAN"
                        value={values.owner.pan}
                        onChange={(event) =>
                            updateOwner({ pan: event.target.value.toUpperCase() })
                        }
                        required
                        maxLength={10}
                        autoCapitalize="characters"
                    />
                    <TextField
                        label="Ownership percentage"
                        type="number"
                        min="0.01"
                        max="100"
                        step="0.01"
                        value={values.owner.ownershipPercent}
                        onChange={(event) =>
                            updateOwner({ ownershipPercent: event.target.value })
                        }
                        required
                    />
                </div>

                <label className="flex min-h-11 items-center gap-2 text-sm text-stone-700">
                    <input
                        type="checkbox"
                        checked={values.owner.director}
                        onChange={(event) =>
                            updateOwner({ director: event.target.checked })
                        }
                    />
                    This stakeholder is a director
                </label>

                <label className="flex min-h-11 items-center gap-2 text-sm text-stone-700">
                    <input
                        type="checkbox"
                        checked={values.owner.executive}
                        onChange={(event) =>
                            updateOwner({ executive: event.target.checked })
                        }
                    />
                    This stakeholder is an executive
                </label>

                <RouteAddressFields
                    title="Owner residential address"
                    value={values.owner.residentialAddress}
                    onChange={(residentialAddress) =>
                        updateOwner({ residentialAddress })
                    }
                />
            </section>

            <section className="space-y-3">
                <h3 className="font-semibold text-stone-900">Settlement bank account</h3>

                <TextField
                    label="Beneficiary name"
                    value={values.settlementAccount.beneficiaryName}
                    onChange={(event) =>
                        updateSettlement({ beneficiaryName: event.target.value })
                    }
                    required
                    maxLength={255}
                />

                <div className="grid gap-3 sm:grid-cols-2">
                    <TextField
                        label="Bank account number"
                        value={values.settlementAccount.accountNumber}
                        onChange={(event) =>
                            updateSettlement({ accountNumber: event.target.value })
                        }
                        required
                        inputMode="numeric"
                        pattern="[0-9]{8,18}"
                        maxLength={18}
                    />
                    <TextField
                        label="IFSC code"
                        value={values.settlementAccount.ifscCode}
                        onChange={(event) =>
                            updateSettlement({
                                ifscCode: event.target.value.toUpperCase(),
                            })
                        }
                        required
                        pattern="[A-Z]{4}0[A-Z0-9]{6}"
                        maxLength={11}
                        autoCapitalize="characters"
                    />
                </div>
            </section>

            <label className="flex items-start gap-3 text-sm text-stone-700">
                <input
                    type="checkbox"
                    className="mt-1"
                    checked={termsAccepted}
                    onChange={(event) => setTermsAccepted(event.target.checked)}
                    required
                />
                <span>
                    I accept the Razorpay Route terms for this restaurant's linked
                    account and settlement setup.
                </span>
            </label>

            {formError && <Alert tone="error">{formError}</Alert>}

            <Button type="submit" loading={loading}>
                {submitLabel}
            </Button>
        </form>
    );
}