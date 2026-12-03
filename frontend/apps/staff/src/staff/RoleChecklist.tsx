import type { HotelRole } from "@qr/api";
import { useId } from "react";
import { roleLabel } from "../hotel/roles";

const blurb: Record<HotelRole, string> = {
    OWNER: "Full control",
    MANAGER: "Runs the hotel day to day",
    KITCHEN: "Prepares orders",
    WAITER: "Serves tables",
    CASHIER: "Takes payments",
};

export const assignableRoles = (actorIsOwner: boolean): HotelRole[] => {
    return actorIsOwner ? ["MANAGER", "KITCHEN", "WAITER", "CASHIER"] : ["KITCHEN", "WAITER", "CASHIER"];
}

interface Props {
    roles: HotelRole[];
    value: HotelRole[];
    onChange: (roles: HotelRole[]) => void;
    legend?: string;
    error?: string| undefined;
}

export const RoleChecklist = ({ roles, value, onChange, legend = "Roles", error }: Props) => {
    const id = useId();
    return (
        <fieldset aria-describedby={error ? `{id}-err` : undefined}>
            <legend className="mb-1 text-sm font-medium text-stone-800">{legend}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
                {roles.map((role) => {
                    const checked = value.includes(role);
                    return (
                        <label
                            key={role}
                            className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-stone-300 bg-white px-3 py-2 has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50"
                        >
                            <input
                                type="checkbox"
                                className="size-5 accent-brand-600"
                                checked={checked}
                                onChange={() => onChange(checked ? value.filter((r) => r !== role) : [...value, role])}
                            />
                            <span>
                                <span className="block text-base">{roleLabel[role]}</span>
                                <span className="block text-xs text-stone-500">{blurb[role]}</span>
                            </span>
                        </label>
                    );
                })}
            </div>
            {error && <p id={`${id}-err`} className="mt-1 text-sm text-red-700">{error}</p>}
        </fieldset>
    );
}