import {cn} from "./cn";

interface Props {
    checked: boolean;
    onChange: (value: boolean) => void;
    label: string;
    disabled?: boolean;
    className?: string;
}
export const Switch = ({ checked, onChange, label, disabled, className} : Props) => {
    return (
        <label className={cn("relative inline-flex min-h-11 min-w-14 cursor-pointer items-center justify-center", disabled && "cursor-not-allowed opacity-50", className)}>
            <input 
                type="checkbox"
                role="switch"
                aria-label={label}
                className="peer sr-only"
                checked={checked}
                disabled={disabled}
                onChange={(e) => onChange(e.target.checked)}
            />
            <span className="h-7 w-12 rounded-full bg-stone-300 transition-colors peer-checked:bg-brand-600 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-600"/>
            <span className="pointer-events-none absolute left-1/2 top-1/2 size-5 -translate-x-[1.375rem] -translate-y-1/2 rounded-full bg-white shadow transition-transform peer-checked:translate-x-[0.125rem]"/>
        </label>
    )
}