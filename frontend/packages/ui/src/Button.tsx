import type { ButtonHTMLAttributes } from "react";
import { cn } from "./cn";

type Variant = "primary" | "secondary" | "danger";

const variants: Record<Variant, string> = {
    primary: "bg-brand-600 text-white hover:bg-brand-700 focus-visible:outline-brand-600",
    secondary: "bg-white text-stone-900 ring-1 ring-inset ring-stone-300 hover:bg-stone-50 focus-visible:outline-brand-500",
    danger: "bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-600",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: Variant;
    block?: boolean;
}


export const buttonStyles = ({ variant = "primary", block, className } :{variant?: Variant, block?: boolean; className?: string } = {}) : string => {
    return cn(
        "inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2 text-base font-medium",
        "transition-colors focus-visible:outline-2 focus-visible:outline-offset-2",
        "disabled:cursor-not-allowed disabled:opacity-50",
        block && "w-full sm:w-auto",
        variants[variant],
        className,
    );
}

export function Button({ variant = "primary", block, className, type = "button", ...rest }: ButtonProps) {
    return (
        <button
            type={type}
            className={cn(
                "inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2 text-base font-medium",
                "transition-colors focus-visible:outline-2 focus-visible:outline-offset-2",
                "disabled:cursor-not-allowed disabled:opacity-50",
                block && "w-full sm:w-auto",
                variants[variant],
                className,
            )}
            {...rest}
        />
    )
}