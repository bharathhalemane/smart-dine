import type { MenuItem } from "@qr/api";
import { Alert, Button, Card, formatMoney, minorToInput, parseMoney, TextField } from "@qr/ui";
import { Plus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { menu } from "../api";
import { describeError } from "../errors";
import { useHotel } from "../hotel/HotelContext";

interface Row {
  key: number;
  id?: string;
  name: string;
  delta: string;
}

const MAX_SIZES = 20;

/** Sizes such as Half and Full. The price of each is the item's price plus or minus a difference. */
export function VariantsCard({ item, onItem }: { item: MenuItem; onItem: (item: MenuItem) => void }) {
  const { hotel } = useHotel();
  const keys = useRef(0);
  const fromItem = (i: MenuItem): Row[] => i.variants.map((v) => ({ key: keys.current++, id: v.id, name: v.name, delta: minorToInput(v.priceDeltaMinor) }));
  const [rows, setRows] = useState<Row[]>(() => fromItem(item));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const [saved, setSaved] = useState(false);

  const change = (key: number, patch: Partial<Row>) => { setRows((r) => r.map((x) => (x.key === key ? { ...x, ...patch } : x))); setSaved(false); };

  const seen = new Set<string>();
  const problems = new Map<number, string>();
  for (const r of rows) {
    const name = r.name.trim().toLowerCase();
    const delta = parseMoney(r.delta, { allowNegative: true });
    if (name === "") problems.set(r.key, "Give this size a name");
    else if (seen.has(name)) problems.set(r.key, "Two sizes cannot have the same name");
    else if (delta === null) problems.set(r.key, "Enter an amount like 0, 40 or -20");
    else if (item.priceMinor + delta < 0) problems.set(r.key, "This would make the price below zero");
    seen.add(name);
  }
  const needTwo = rows.length === 1;
  const valid = problems.size === 0 && !needTwo;

  async function save() {
    setBusy(true);
    setError(undefined);
    setSaved(false);
    try {
      const updated = await menu.replaceVariants(hotel.id, item.id, rows.map((r) => ({
        ...(r.id && { id: r.id }), name: r.name.trim(), priceDeltaMinor: parseMoney(r.delta, { allowNegative: true })!,
      })));
      setRows(fromItem(updated));
      onItem(updated);
      setSaved(true);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <h2 className="text-lg font-semibold">Sizes</h2>
      <p className="mb-3 text-sm text-stone-600">
        For items sold in more than one size, such as Half and Full. Customers pick one. Leave empty if the item has a single price.
        Prices are shown as the item price ({formatMoney(item.priceMinor, item.currency)}) plus the difference.
      </p>
      {error !== undefined && <Alert tone="error" className="mb-3">{describeError(error)}</Alert>}
      {saved && <Alert tone="success" className="mb-3">Sizes saved.</Alert>}
      <ul className="space-y-3">
        {rows.map((r, i) => {
          const delta = parseMoney(r.delta, { allowNegative: true });
          return (
            <li key={r.key} className="grid grid-cols-[1fr_auto] items-start gap-x-2 gap-y-1 sm:grid-cols-[2fr_1fr_auto]">
              <TextField label={`Size ${i + 1} name`} value={r.name} maxLength={40} onChange={(e) => change(r.key, { name: e.target.value })} />
              <TextField label={`Size ${i + 1} price difference (rupees)`} inputMode="decimal" value={r.delta}
                onChange={(e) => change(r.key, { delta: e.target.value })} className="col-start-1 sm:col-start-auto"
                hint={delta !== null ? `Customer pays ${formatMoney(item.priceMinor + delta, item.currency)}` : undefined} />
              <button type="button" aria-label={`Remove size ${i + 1}`} onClick={() => { setRows((x) => x.filter((y) => y.key !== r.key)); setSaved(false); }}
                className="row-start-1 col-start-2 mt-6 inline-flex size-11 items-center justify-center rounded-lg text-stone-600 hover:bg-stone-100 sm:row-start-auto sm:col-start-auto">
                <Trash2 className="size-5" aria-hidden />
              </button>
              {problems.get(r.key) && <p className="col-span-full text-sm text-red-700">{problems.get(r.key)}</p>}
            </li>
          );
        })}
      </ul>
      {needTwo && <p className="mt-3 text-sm text-red-700">Add at least two sizes, or remove this one.</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="secondary" disabled={rows.length >= MAX_SIZES}
          onClick={() => { setRows((r) => [...r, { key: keys.current++, name: "", delta: rows.length === 0 ? "0" : "" }]); setSaved(false); }}>
          <Plus className="mr-1 size-4" aria-hidden />Add a size
        </Button>
        <Button disabled={busy || !valid} onClick={() => void save()}>{busy ? "Saving..." : "Save sizes"}</Button>
      </div>
    </Card>
  );
}
