import { TextField } from "@qr/ui";
import type { RouteAddressInput } from "@qr/api";

interface RouteAddressFieldsProps {
    title: string;
    value: RouteAddressInput;
    onChange: (address: RouteAddressInput) => void;
}

export function RouteAddressFields({
    title,
    value,
    onChange,
}: RouteAddressFieldsProps) {
    const set = (field: keyof RouteAddressInput, next: string) => {
        onChange({ ...value, [field]: next });
    };

    return (
        <fieldset className="space-y-3">
            <legend className="mb-3 text-sm font-semibold text-stone-900">
                {title}
            </legend>

            <TextField
                label="Street address"
                value={value.street1}
                onChange={(event) => set("street1", event.target.value)}
                required
                maxLength={100}
                autoComplete="street-address"
            />

            <TextField
                label="Address line 2 (optional)"
                value={value.street2}
                onChange={(event) => set("street2", event.target.value)}
                maxLength={100}
            />

            <div className="grid gap-3 sm:grid-cols-2">
                <TextField
                    label="City"
                    value={value.city}
                    onChange={(event) => set("city", event.target.value)}
                    required
                    maxLength={100}
                    autoComplete="address-level2"
                />
                <TextField
                    label="State"
                    value={value.state}
                    onChange={(event) => set("state", event.target.value)}
                    required
                    minLength={2}
                    maxLength={32}
                    autoComplete="address-level1"
                />
                <TextField
                    label="Postal code"
                    value={value.postalCode}
                    onChange={(event) => set("postalCode", event.target.value)}
                    required
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    autoComplete="postal-code"
                />
                <TextField
                    label="Country code"
                    value={value.country}
                    onChange={(event) =>
                        set("country", event.target.value.toUpperCase())
                    }
                    required
                    pattern="[A-Z]{2}"
                    maxLength={2}
                    hint="Use IN for India."
                />
            </div>
        </fieldset>
    );
}