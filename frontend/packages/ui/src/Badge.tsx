import { type ReactNode } from "react";
import { cn } from "./cn";

type Tone = "neutral" | "success" | "warning" | "danger";

const tones: Record<Tone, string> = {
    neutral: "bg-stone-100 text-stone-700 ring-stone-200",
    success: "bg-green-50 text-green-800 ring-green-200",
    warning: "bg-amber-50 text-amber-900 ring-amber-200",
    danger: "bg-red-50 text-red-800 ring-red-200",
};

export const Badge = ({ tone = "neutral", children } : {tone?:Tone; children: ReactNode}) => {
    return (
        <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset", tones[tone])}>{ children }</span>
    )
}