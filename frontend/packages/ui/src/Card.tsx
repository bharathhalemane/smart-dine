import type { HTMLAttributes } from "react";
import { cn } from "./cn";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Lifts slightly on hover. Only for cards that are links or buttons as a whole. */
  interactive?: boolean;
}

export function Card({ className, interactive, ...rest }: CardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl bg-white p-4 shadow-card ring-1 ring-stone-900/5 sm:p-6",
        interactive && "transition duration-200 ease-soft hover:-translate-y-0.5 hover:shadow-lift",
        className,
      )}
      {...rest}
    />
  );
}
