import { useId, type SelectHTMLAttributes } from "react";
import { cn } from "./cn";

export interface SelectFieldProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "id"> {
    label: string;
    error?: string | undefined;
    hint?: string;
}

export const SelectField = ({ label, error, hint, className, children, ...rest }: SelectFieldProps) => {
    const id = useId();
    const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
    return (
        <div className={className}>
            <label htmlFor={id} className="mb-1 block text-sm font-medium text-stone-800">{label}</label>
            <select
                id={id}
                aria-invalid={error ? true : undefined}
                aria-describedby={describedBy}
                className={cn(
                    "block min-h-11 w-full rounded-lg border bg-white px-3 py-2 text-base text-stone-900",
                    "focus:outline-2 focus:outline-offset-0 focus:outline-brand-600",
                    error ? "border-red-500" : "border-stone-300",
                )}
                {...rest}
            >
                {children}
            </select>
            {error ? (
                <p className="mt-1 text-sm text-red-700" id={`${id}-error`}>{error}</p>
            ) : hint ? (
                <p className="mt-1 text-sm text-stone-500" id={`${id}-hint`}>{hint}</p>
            ) : null}
        </div>
    );
}