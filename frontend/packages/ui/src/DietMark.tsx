import { cn } from "./cn";

type Diet = "VEG" | "NON_VEG" | "EGG" | "VEGAN";

const look: Record<Diet, { label: string; color: string }> = {
    VEG: { label: "Vegetarian", color: "border-green-600 text-green-600" },
    VEGAN: { label: "Vegan", color: "border-green-600 text-green-600" },
    EGG: { label: "Contains egg", color: "border-amber-500 text-amber-500" },
    NON_VEG: { label: "Non-vegetarian", color: "border-red-600 text-red-600" },
};

export const DietMark = ({ diet, className }: { diet: Diet | null | undefined; className?: string }) => {
    if (!diet) return null;
    const { label, color } = look[diet];
    
    return (
        <span role="img" aria-label={label} title={label} className={
            cn("inline-flex size-4 shrink-0 items-center justify-center rounded-[3px] border-2", color, className)
        }>
            <span className="size-2 rounded-full bg-current" />
        </span>
    );
}