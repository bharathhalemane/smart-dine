import type { ButtonHTMLAttributes } from "react";
import { cn } from "./cn";
import { Spinner } from "./Spinner";

type Variant = "primary" | "secondary" | "danger" | "ghost";

const variants: Record<Variant, string> = {
  primary:
    "bg-brand-gradient text-white shadow-sm shadow-brand-900/25 hover:brightness-110 active:brightness-95 focus-visible:outline-brand-600",
  secondary:
    "bg-white text-stone-900 shadow-sm ring-1 ring-inset ring-stone-300 hover:bg-stone-50 hover:ring-stone-400 focus-visible:outline-stone-500",
  danger: "bg-red-600 text-white shadow-sm hover:bg-red-700 focus-visible:outline-red-600",
  ghost: "text-brand-800 hover:bg-brand-50 focus-visible:outline-brand-600",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  /** Full width on phones, natural width from the sm breakpoint up. */
  block?: boolean;
  /** Shows a spinner and ignores clicks while something is being saved. */
  loading?: boolean;
}

/** The look of a button, for things that are not <button>: a router <Link>, say. */
export function buttonStyles({ variant = "primary", block, className }: { variant?: Variant; block?: boolean; className?: string } = {}): string {
  return cn(
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2 text-base font-semibold",
    "transition duration-150 ease-soft active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2",
    "disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100",
    block && "w-full sm:w-auto",
    variants[variant],
    className,
  );
}

/** At least 44px tall (the smallest comfortable touch target) on every screen. */
export function Button({ variant = "primary", block, loading, className, type = "button", disabled, children, ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonStyles({ variant, ...(block !== undefined && { block }), ...(className !== undefined && { className }) })}
      {...rest}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}
