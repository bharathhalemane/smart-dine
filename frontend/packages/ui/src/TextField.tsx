
import { useId, useState, type InputHTMLAttributes } from "react";
import { cn } from "./cn";

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "id">{
    label: string;
    error?: string | undefined;
    hint?: string;
    revealable?: boolean;
}

export const TextField = ({ label, error, hint, revealable, type = "text", className, ...rest }: TextFieldProps)=>{
    const id = useId();
    const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
    const [shown, setShown] = useState(false);
    const effectiveType = revealable && shown ? "text" : type;

    return (
        <div className={className}>
            <label htmlFor={id} className="mb-1 block text-sm font-medium text-stone-800">{label}</label>
            <div className="relative">
                <input
                    id={id}
                    type={effectiveType}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={describedBy}
                    className={cn(
                        "block min-h-11 w-full rounded-lg border bg-white px-3 py-2 text-base text-stone-900",
                        "placeholder:text-stone-400 focus:outline-2 focus:outline-offset-0 focus:outline-brand-600",
                        error ? "border-red-500" : "border-stone-300",
                        revealable && "pr-16",
                    )}
                    {...rest}
                />
                {revealable && (
                    <button
                        className="absolute inset-y-0 right-0 min-w-14 px-3 text-sm font-medium text-stone-600 hover:text-stone-900"
                        type="button"
                        onClick={() => setShown((s) => !s)}
                        aria-label={shown ? "Hide Password" : "Show password"}
                    >{shown ? "Hide" : "Show"}</button>
                )}
                <div>
                    {error ? (
                        <p className="mt-1 text-sm text-red-700" id={`${id}-error`}> {error}</p>
                    ) : hint ? (<p className="mt-1 text-sm text-stone-500" id={`${id}-hint`}>{hint}</p>) : null}
                </div>
            </div>
        </div>
    );
}