import { Minus, Plus, UtensilsCrossed } from "lucide-react";
import { DietMark, formatMoney } from "@qr/ui";
import type { PublicMenuItem } from "../api/customerApi";

interface Props {
  item: PublicMenuItem;
  currency: string;
  /** How many of this item are in the cart, across every choice of size and add-ons. */
  inCart: number;
  /** An item with no sizes or add-ons can be added and changed straight from the row. */
  onAddSimple: () => void;
  onRemoveSimple: () => void;
  onCustomize: () => void;
}

export const isCustomizable = (item: PublicMenuItem) => item.variants.length > 0 || item.addOnGroups.length > 0;

/** The lowest price a guest can pay for this item, and whether other sizes cost more. */
export function startingPrice(item: PublicMenuItem): { minor: number; onwards: boolean } {
  if (item.variants.length === 0) return { minor: item.priceMinor, onwards: false };
  const deltas = item.variants.map((v) => v.priceDeltaMinor);
  const min = Math.min(...deltas);
  return { minor: item.priceMinor + min, onwards: deltas.some((d) => d !== min) };
}

export function MenuItemRow({ item, currency, inCart, onAddSimple, onRemoveSimple, onCustomize }: Props) {
  const price = startingPrice(item);
  const custom = isCustomizable(item);

  return (
    <article className="flex gap-4 border-b border-stone-300 py-5 last:border-b-0">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <DietMark diet={item.diet} />
          {inCart > 0 && (
            <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-800">{inCart} in cart</span>
          )}
        </div>
        <h3 className="mt-1 text-base font-semibold text-stone-900">{item.name}</h3>
        <p className="mt-0.5 text-sm font-medium text-stone-800">
          {formatMoney(price.minor, currency)}
          {price.onwards && <span className="font-normal text-stone-500"> onwards</span>}
        </p>
        {item.description && <p className="mt-1.5 line-clamp-2 text-sm text-stone-600">{item.description}</p>}
      </div>

        <div className="flex w-28 shrink-0 flex-col items-stretch gap-2 self-start">
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.name}
            loading="lazy"
            decoding="async"
            // onError={() => setBroken(true)}
            className="h-24 w-28 rounded-2xl object-cover"
          />
        ) : (
          <div className="flex h-24 w-28 items-center justify-center rounded-2xl bg-brand-50 text-brand-300" aria-hidden>
            <UtensilsCrossed className="size-8" />
          </div>
        )}

        {!item.available ? (
          <span className="inline-flex min-h-9 w-full items-center justify-center rounded-xl bg-stone-100 text-sm font-semibold text-stone-500">
            Sold out
          </span>
        ) : !custom && inCart > 0 ? (
          <div className="flex min-h-9 w-full items-center justify-between rounded-xl bg-white shadow-sm ring-1 ring-brand-300">
            <button type="button" aria-label={`Remove one ${item.name}`} onClick={onRemoveSimple} className="inline-flex size-9 items-center justify-center text-brand-800">
              <Minus className="size-4" aria-hidden />
            </button>
            <span className="text-sm font-bold text-brand-900" aria-live="polite">{inCart}</span>
            <button type="button" aria-label={`Add one more ${item.name}`} onClick={onAddSimple} className="inline-flex size-9 items-center justify-center text-brand-800">
              <Plus className="size-4" aria-hidden />
            </button>
          </div>
        ) : (
          <button
            type="button"
            aria-label={`Add ${item.name}`}
            onClick={custom ? onCustomize : onAddSimple}
            className="inline-flex min-h-9 w-full items-center justify-center gap-1 rounded-xl bg-white text-sm font-bold text-brand-800 shadow-sm ring-1 ring-brand-300 transition hover:bg-brand-50 active:scale-95"
          >
            Add <Plus className="size-4" aria-hidden />
          </button>
        )}

        {item.available && custom && <span className="-mt-1 text-center text-[11px] text-stone-500">Customizable</span>}
      </div>
    </article>
  );
}
