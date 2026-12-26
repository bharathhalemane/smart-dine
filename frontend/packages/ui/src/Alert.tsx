import { type ReactNode } from "react";
import { cn } from "./cn";

type Tone = "error" | "success" | "info";

const tones: Record<Tone, string> = {
    error: "bg-red-50 text-red-900 ring-red-200",
    success: "bg-green-50 text-green-900 ring-green-200",
    info: "bg-brand-50 text-stone-900 ring-brand-100",
};

export const Alert = ({ tone = "info", children, className }: { tone?: Tone; children: ReactNode; className?: string }) => {
    return (
        <div
            role={tone === "error" ? "alert" : "status"}
            className={cn("rounded-lg px-3 py-2 text-sm ring-1 ring-inset", tones[tone], className)}>{children}</div>
    );
}