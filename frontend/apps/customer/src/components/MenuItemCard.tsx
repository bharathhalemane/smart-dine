import { useState } from "react";
import { Button, Card } from "@qr/ui";
import type { CartLine, PublicMenuItem } from "../api/customerApi";

export function MenuItemCard({
    item,
    currency,
  onAdd,
}: {
        item: PublicMenuItem;
    currency: string;
  onAdd: (line: CartLine) => void;
    }) {
    const formatMoney = (minor: number) => new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(minor / 100);
  const [variantId, setVariantId] = useState(item.variants[0]?.id ?? "");
  const [selected, setSelected] = useState<Record<string, string[]>>({});

  const valid = item.addOnGroups.every((group) => {
    const count = selected[group.id]?.length ?? 0;
    return count >= group.minSelect && count <= group.maxSelect;
  });

  const variant = item.variants.find((value) => value.id === variantId);
  const optionTotal = item.addOnGroups.reduce(
    (total, group) =>
      total +
      group.options
        .filter((option) => selected[group.id]?.includes(option.id))
        .reduce((sum, option) => sum + option.priceMinor, 0),
    0,
  );
  const displayPrice =
    item.priceMinor + (variant?.priceDeltaMinor ?? 0) + optionTotal;

  function toggleOption(groupId: string, optionId: string, max: number) {
    setSelected((current) => {
      const chosen = current[groupId] ?? [];
      const next = chosen.includes(optionId)
        ? chosen.filter((id) => id !== optionId)
        : chosen.length < max
          ? [...chosen, optionId]
          : chosen;

      return { ...current, [groupId]: next };
    });
  }

  return (
    <Card className="space-y-3">
      <div>
        <h3 className="font-semibold">{item.name}</h3>
        {item.description && (
          <p className="text-sm text-stone-600">{item.description}</p>
        )}
              <p className="mt-1">{ formatMoney(displayPrice)}</p>
      </div>

      {item.variants.length > 0 && (
        <label className="block text-sm">
          Option
          <select
            className="mt-1 block min-h-11 w-full rounded-lg border px-3"
            value={variantId}
            onChange={(event) => setVariantId(event.target.value)}
          >
            {item.variants.map((variantOption) => (
              <option key={variantOption.id} value={variantOption.id}>
                {variantOption.name}
              </option>
            ))}
          </select>
        </label>
      )}

      {item.addOnGroups.map((group) => (
        <fieldset key={group.id}>
          <legend className="text-sm font-medium">{group.name}</legend>
          {group.options.map((option) => (
            <label key={option.id} className="flex min-h-10 items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={(selected[group.id] ?? []).includes(option.id)}
                onChange={() => toggleOption(group.id, option.id, group.maxSelect)}
              />
              {option.name} · {formatMoney(option.priceMinor)}
            </label>
          ))}
        </fieldset>
      ))}

      <Button
        disabled={!item.available || !valid}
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
        {item.available ? "Add" : "Sold out"}
      </Button>
    </Card>
  );
}