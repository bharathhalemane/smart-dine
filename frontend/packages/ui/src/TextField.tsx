import { useId, useState, type InputHTMLAttributes } from "react";
import { cn } from "./cn";

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "id"> {
  label: string;
  /** Shown in red under the field. Also marks the field invalid for screen readers. */
  error?: string | undefined;
  hint?: string;
  /** Adds a Show/Hide button. Only for type="password". */
  revealable?: boolean;
}

/** 16px text (phones zoom into smaller inputs), 44px tall, label always visible. */
export function TextField({ label, error, hint, revealable, type = "text", className, ...rest }: TextFieldProps) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  const [shown, setShown] = useState(false);
  const effectiveType = revealable && shown ? "text" : type;

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-stone-800">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={effectiveType}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            "block min-h-11 w-full rounded-xl border bg-white px-3.5 py-2 text-base text-stone-900 shadow-sm",
            "transition duration-150 placeholder:text-stone-400 focus:outline-2 focus:outline-offset-0 focus:outline-brand-600/40",
            error ? "border-red-500" : "border-stone-300 hover:border-stone-400 focus:border-brand-600",
            revealable && "pr-16",
          )}
          {...rest}
        />
        {revealable && (
          <button
            type="button"
            onClick={() => setShown((s) => !s)}
            className="absolute inset-y-0 right-0 min-w-14 px-3 text-sm font-medium text-stone-600 hover:text-stone-900"
            aria-label={shown ? "Hide password" : "Show password"}
          >
            {shown ? "Hide" : "Show"}
          </button>
        )}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-sm text-red-700">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1 text-sm text-stone-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
