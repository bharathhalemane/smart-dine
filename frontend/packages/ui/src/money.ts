export const formatMoney = (minor: number, currency= "INR"): string => {
    const sign = minor < 0 ? "-" : "";
    const abs = Math.abs(minor);
    const whole = abs % 100 === 0;
    return (
        sign +
        new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency,
            minimumFractionDigits: whole ? 0 : 2,
            maximumFractionDigits: 2,
        }).format(abs / 100)
    );
}

export const parseMoney = (text: string, {
    allowNegative = false } = {}) : number | null => {
    const cleaned = text.replace(/[₹,\s]/g, "");
    const match = /^(-)?(\d+)(?:\.(\d{1,2}))?$/.exec(cleaned);
    if (!match) return null;
    if (match[1] && !allowNegative) return null;
    const minor = Number(match[2]) * 100 + Number((match[3] ?? "").padEnd(2, "0"));
    if (!Number.isSafeInteger(minor)) return null;
    return match[1] ? -minor : minor;
}

export const minorToInput = (minor: number) : string => {
    const sign = minor < 0 ? "-" : "";
    const abs = Math.abs(minor);
    const frac = abs % 100;
    return `${sign}${Math.floor(abs / 100)}${frac === 0 ? "" : "." + String(frac).padStart(2, "0")}`;
}