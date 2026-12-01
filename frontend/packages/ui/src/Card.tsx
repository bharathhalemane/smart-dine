import type { HTMLAttributes } from "react";
import {cn} from "./cn";

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
    return (
        <div className={cn("rounded-xl bg-white p-4 shadow-sm ring-1 ring-stone-200 sm:p-6", className)}
            {...rest}
        />
    );
}