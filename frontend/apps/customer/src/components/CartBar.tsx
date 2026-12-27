import { ShoppingBag } from "lucide-react";
import { formatMoney } from "@qr/ui";

/** Pinned to the bottom of the screen whenever the cart has something in it. */
export function CartBar({ count, totalMinor, currency, onOpen }: { count: number; totalMinor: number | undefined; currency: string; onOpen: () => void }) {
  if (count === 0) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
      <button
        type="button"
        onClick={onOpen}
        className="bg-brand-gradient pointer-events-auto mx-auto flex min-h-14 w-full max-w-2xl items-center justify-between gap-3 rounded-2xl px-5 text-white shadow-lg shadow-brand-900/30 transition active:scale-[0.99]"
      >
        <span className="flex items-center gap-2 font-semibold">
          <ShoppingBag className="size-5" aria-hidden />
          {count} {count === 1 ? "item" : "items"}
          <span className="font-normal opacity-90">· {totalMinor === undefined ? "…" : formatMoney(totalMinor, currency)}</span>
        </span>
        <span className="font-semibold">View cart</span>
      </button>
    </div>
  );
}
