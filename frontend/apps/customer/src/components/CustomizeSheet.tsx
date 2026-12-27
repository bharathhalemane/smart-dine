import { useState } from "react";
import { Button, formatMoney } from "@qr/ui";
import type { CartLine, PublicMenuItem } from "../api/customerApi";
import { Sheet } from "./Sheet";

interface Props {
  item: PublicMenuItem;
  currency: string;
  onClose: () => void;
  onAdd: (line: CartLine) => void;
}

const hint = (min: number, max: number) =>
  min > 0 ? (min === max ? `Choose ${min}` : `Choose ${min} to ${max}`) : `Optional, up to ${max}`;

/** Pick a size and add-ons for one item, then add it to the cart. */
export function CustomizeSheet({ item, currency, onClose, onAdd }: Props) {
  const [variantId, setVariantId] = useState(item.variants[0]?.id ?? "");
  const [selected, setSelected] = useState<Record<string, string[]>>({});
  const money = (minor: number) => formatMoney(minor, currency);

  const valid = item.addOnGroups.every((group) => {
    const count = selected[group.id]?.length ?? 0;
    return count >= group.minSelect && count <= group.maxSelect;
  });

  const variant = item.variants.find((v) => v.id === variantId);
  const optionTotal = item.addOnGroups.reduce(
    (total, group) =>
      total +
      group.options.filter((o) => selected[group.id]?.includes(o.id)).reduce((sum, o) => sum + o.priceMinor, 0),
    0,
  );
  const price = item.priceMinor + (variant?.priceDeltaMinor ?? 0) + optionTotal;

  function toggle(groupId: string, optionId: string, max: number) {
    setSelected((current) => {
      const chosen = current[groupId] ?? [];
      const next = chosen.includes(optionId)
        ? chosen.filter((id) => id !== optionId)
        : max === 1
          ? [optionId] // a single choice swaps instead of piling up
          : chosen.length < max
            ? [...chosen, optionId]
            : chosen;
      return { ...current, [groupId]: next };
    });
  }

  return (
    <Sheet
      title={item.name}
      onClose={onClose}
      footer={
        <Button
          block
          disabled={!valid}
          onClick={() =>
            onAdd({
              itemId: item.id,
              variantId: variantId || null,
              optionIds: Object.values(selected).flat(),
              quantity: 1,
              note: null,
            })
          }
        >
          Add item · {money(price)}
        </Button>
      }
    >
      {item.description && <p className="text-sm text-stone-600">{item.description}</p>}

      {item.variants.length > 0 && (
        <fieldset>
          <legend className="font-semibold">Size</legend>
          <p className="text-xs text-stone-500">Choose 1</p>
          <div className="mt-2 space-y-1">
            {item.variants.map((v) => (
              <label key={v.id} className="flex min-h-11 items-center justify-between gap-3 rounded-xl px-3 ring-1 ring-stone-200 has-[:checked]:bg-brand-50 has-[:checked]:ring-brand-400">
                <span className="flex items-center gap-3">
                  <input type="radio" name="variant" className="size-4 accent-brand-600" checked={variantId === v.id} onChange={() => setVariantId(v.id)} />
                  {v.name}
                </span>
                <span className="text-sm text-stone-600">{money(item.priceMinor + v.priceDeltaMinor)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {item.addOnGroups.map((group) => (
        <fieldset key={group.id}>
          <legend className="font-semibold">{group.name}</legend>
          <p className="text-xs text-stone-500">{hint(group.minSelect, group.maxSelect)}</p>
          <div className="mt-2 space-y-1">
            {group.options.map((option) => (
              <label key={option.id} className="flex min-h-11 items-center justify-between gap-3 rounded-xl px-3 ring-1 ring-stone-200 has-[:checked]:bg-brand-50 has-[:checked]:ring-brand-400">
                <span className="flex items-center gap-3">
                  <input
                    type={group.minSelect === 1 && group.maxSelect === 1 ? "radio" : "checkbox"}
                    name={`group-${group.id}`}
                    className="size-4 accent-brand-600"
                    checked={(selected[group.id] ?? []).includes(option.id)}
                    onChange={() => toggle(group.id, option.id, group.maxSelect)}
                  />
                  {option.name}
                </span>
                <span className="text-sm text-stone-600">{option.priceMinor > 0 ? `+ ${money(option.priceMinor)}` : "Free"}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
    </Sheet>
  );
}
