import type { BillingProfile, UpdateBillingProfileInput } from "@qr/api";

export interface BillingFormValues {
    legalName: string;
    gstin: string;
    pan: string;
    billingAddress: string;
    state: string;
    contactName: string;
    contactEmail: string;
    contactPhone: string;
    bankName: string;
    bankAccountHolder: string;
    bankIfsc: string;
    bankAccountLast4: string;
}

export type BillingField = keyof BillingFormValues;
export type BillingErrors = Partial<Record<BillingField, string>>;

export const fromProfile = (p?: BillingProfile) : BillingFormValues => ({
    legalName: p?.legalName ?? "",
    gstin: p?.gstin ?? "",
    pan: p?.pan ?? "",
    billingAddress: p?.billingAddress ?? "",
    state: p?.state ?? "",
    contactName: p?.contactName ?? "",
    contactEmail: p?.contactEmail ?? "",
    contactPhone: p?.contactPhone ?? "",
    bankName: p?.bankName ?? "",
    bankAccountHolder: p?.bankAccountHolder ?? "",
    bankIfsc: p?.bankIfsc ?? "",
    bankAccountLast4: p?.bankAccountLast4 ?? "",
});

export const toPatch = (v: BillingFormValues): UpdateBillingProfileInput => ({
    legalName: v.legalName.trim(),
    gstin: v.gstin.trim().toUpperCase(),
    pan: v.pan.trim().toUpperCase(),
    billingAddress: v.billingAddress.trim(),
    state: v.state.trim(),
    contactName: v.contactName.trim(),
    contactEmail: v.contactEmail.trim(),
    contactPhone: v.contactPhone.trim(),
    bankName: v.bankName.trim(),
    bankAccountHolder: v.bankAccountHolder.trim(),
    bankIfsc: v.bankIfsc.trim().toUpperCase(),
    bankAccountLast4: v.bankAccountLast4.trim(),
});

const GSTIN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const PAN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const IFSC = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const LAST4 = /^[0-9]{4}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const validate = (values: BillingFormValues): BillingErrors => {
    const v = toPatch(values);
    const errors: BillingErrors = {};
    if (v.gstin && !GSTIN.test(v.gstin)) errors.gstin = "A GSTIN has 15 characters, like 29ABCDE1234F1Z5.";
    if (v.pan && !PAN.test(v.pan)) errors.pan = "A PAN has 10 characters, like ABCDE1234F.";
    if (v.bankIfsc && !IFSC.test(v.bankIfsc)) errors.bankIfsc = "An IFSC has 11 characters, like HDFC0001234.";
    if (v.bankAccountLast4 && !LAST4.test(v.bankAccountLast4)) errors.bankAccountLast4 = "Enter exactly 4 digits.";
    if (v.contactEmail && !EMAIL.test(v.contactEmail)) errors.contactEmail = "Enter a valid email address.";
    return errors;
};

export const GST_STATES: readonly { code: string; name: string }[] = [
    { code: "01", name: "Jammu and Kashmir" },
    { code: "02", name: "Himachal Pradesh" },
    { code: "03", name: "Punjab" },
    { code: "04", name: "Chandigarh" },
    { code: "05", name: "Uttarakhand" },
    { code: "06", name: "Haryana" },
    { code: "07", name: "Delhi" },
    { code: "08", name: "Rajasthan" },
    { code: "09", name: "Uttar Pradesh" },
    { code: "10", name: "Bihar" },
    { code: "11", name: "Sikkim" },
    { code: "12", name: "Arunachal Pradesh" },
    { code: "13", name: "Nagaland" },
    { code: "14", name: "Manipur" },
    { code: "15", name: "Mizoram" },
    { code: "16", name: "Tripura" },
    { code: "17", name: "Meghalaya" },
    { code: "18", name: "Assam" },
    { code: "19", name: "West Bengal" },
    { code: "20", name: "Jharkhand" },
    { code: "21", name: "Odisha" },
    { code: "22", name: "Chhattisgarh" },
    { code: "23", name: "Madhya Pradesh" },
    { code: "24", name: "Gujarat" },
    { code: "26", name: "Dadra and Nagar Haveli and Daman and Diu" },
    { code: "27", name: "Maharashtra" },
    { code: "29", name: "Karnataka" },
    { code: "30", name: "Goa" },
    { code: "31", name: "Lakshadweep" },
    { code: "32", name: "Kerala" },
    { code: "33", name: "Tamil Nadu" },
    { code: "34", name: "Puducherry" },
    { code: "35", name: "Andaman and Nicobar Islands" },
    { code: "36", name: "Telangana" },
    { code: "37", name: "Andhra Pradesh" },
    { code: "38", name: "Ladakh" },
];

export const stateMismatch = (gstin: string, state: string): string | undefined => {
    const g = gstin.trim().toUpperCase();
    if (!GSTIN.test(g) || !state.trim()) return undefined;
    const fromGstin = GST_STATES.find((s) => s.code === g.slice(0, 2));
    if (!fromGstin || fromGstin.name === state.trim()) return undefined;
    return `This GSTIN starts with ${fromGstin.code}, which is ${fromGstin.name}, but the state is ${state.trim()}. Check both before invoices are issued.`;
};

export const missingForInvoices = (values: BillingFormValues): string[] => {
    const v = toPatch(values);
    const missing: string[] = [];
    if (!v.legalName) missing.push("legal name");
    if (!v.billingAddress) missing.push("billing address");
    if (!v.state) missing.push("state");
    if (!v.contactEmail) missing.push("contact email");
    return missing;
};
