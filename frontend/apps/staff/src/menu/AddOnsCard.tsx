import type { MenuItem } from "@qr/api";
import { Alert, Button, Card, minorToInput, parseMoney, TextField } from "@qr/ui";
import { Plus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { menu } from "../api";
import { describeError } from "../errors";
import { useHotel } from "../hotel/HotelContext";

interface OptionRow { key: number; id?: string; name: string; price: string }
interface GroupRow { key: number; id?: string; name: string; min: string; max: string; options: OptionRow[] }

const MAX_GROUPS = 10;
const MAX_OPTIONS = 20;

const whole = (text: string) => (/^\d+$/.test(text.trim()) ? Number(text) : null);

/** Extras such as "Toppings" (pick up to 3) or "Spice level" (pick exactly 1). */
export function AddOnsCard({ item, onItem }: { item: MenuItem; onItem: (item: MenuItem) => void }) {
  const { hotel } = useHotel();
  const keys = useRef(0);
  const fromItem = (i: MenuItem): GroupRow[] => i.addOnGroups.map((g) => ({
    key: keys.current++, id: g.id, name: g.name, min: String(g.minSelect), max: String(g.maxSelect),
    options: g.options.map((o) => ({ key: keys.current++, id: o.id, name: o.name, price: minorToInput(o.priceMinor) })),
  }));
  const [groups, setGroups] = useState<GroupRow[]>(() => fromItem(item));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const [saved, setSaved] = useState(false);

  const touch = () => setSaved(false);
  const patchGroup = (key: number, patch: Partial<GroupRow>) => { setGroups((g) => g.map((x) => (x.key === key ? { ...x, ...patch } : x))); touch(); };
  const patchOption = (gKey: number, oKey: number, patch: Partial<OptionRow>) => {
    setGroups((g) => g.map((x) => (x.key === gKey ? { ...x, options: x.options.map((o) => (o.key === oKey ? { ...o, ...patch } : o)) } : x)));
    touch();
  };

  function problemsOf(g: GroupRow, others: GroupRow[]): string[] {
    const out: string[] = [];
    const name = g.name.trim().toLowerCase();
    if (name === "") out.push("Give this group a name");
    else if (others.some((o) => o !== g && o.name.trim().toLowerCase() === name)) out.push("Two groups cannot have the same name");
    if (g.options.length === 0) out.push("Add at least one option");
    const optionNames = new Set<string>();
    for (const o of g.options) {
      const n = o.name.trim().toLowerCase();
      if (n === "") out.push("Every option needs a name");
      else if (optionNames.has(n)) out.push(`"${o.name.trim()}" is listed twice`);
      optionNames.add(n);
      if (parseMoney(o.price) === null) out.push(`Enter the extra price for "${o.name.trim() || "the option"}", like 0 or 20`);
    }
    const min = whole(g.min);
    const max = whole(g.max);
    if (min === null || max === null) out.push("Minimum and maximum must be whole numbers");
    else {
      if (max < 1) out.push("Maximum must be at least 1");
      if (min > max) out.push("Minimum cannot be more than the maximum");
      if (max > g.options.length) out.push("Maximum cannot be more than the number of options");
    }
    return out;
  }

  const allProblems = groups.map((g) => problemsOf(g, groups));
  const valid = allProblems.every((p) => p.length === 0);

  async function save() {
    setBusy(true);
    setError(undefined);
    setSaved(false);
    try {
      const updated = await menu.replaceAddOnGroups(hotel.id, item.id, groups.map((g) => ({
        ...(g.id && { id: g.id }), name: g.name.trim(), minSelect: whole(g.min)!, maxSelect: whole(g.max)!,
        options: g.options.map((o) => ({ ...(o.id && { id: o.id }), name: o.name.trim(), priceMinor: parseMoney(o.price)! })),
      })));
      setGroups(fromItem(updated));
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
      <h2 className="text-lg font-semibold">Extras</h2>
      <p className="mb-3 text-sm text-stone-600">
        Optional choices such as toppings or spice level. Each group says how many the customer must or may pick.
      </p>
      {error !== undefined && <Alert tone="error" className="mb-3">{describeError(error)}</Alert>}
      {saved && <Alert tone="success" className="mb-3">Extras saved.</Alert>}

      <div className="space-y-4">
        {groups.map((g, gi) => (
          <section key={g.key} role="group" aria-label={`Extras group ${gi + 1}`} className="rounded-lg border border-stone-200 p-3">
            <div className="grid grid-cols-[1fr_auto] items-start gap-2">
              <TextField label="Group name" value={g.name} maxLength={40} onChange={(e) => patchGroup(g.key, { name: e.target.value })} hint="For example Toppings" />
              <button type="button" aria-label={`Remove extras group ${gi + 1}`} onClick={() => { setGroups((x) => x.filter((y) => y.key !== g.key)); touch(); }}
                className="mt-6 inline-flex size-11 items-center justify-center rounded-lg text-stone-600 hover:bg-stone-100"><Trash2 className="size-5" aria-hidden /></button>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <TextField label="Pick at least" inputMode="numeric" value={g.min} onChange={(e) => patchGroup(g.key, { min: e.target.value })} hint="0 means optional" />
              <TextField label="Pick at most" inputMode="numeric" value={g.max} onChange={(e) => patchGroup(g.key, { max: e.target.value })} />
            </div>
            <ul className="mt-3 space-y-2">
              {g.options.map((o, oi) => (
                <li key={o.key} className="grid grid-cols-[1fr_6.5rem_auto] items-end gap-2">
                  <TextField label={`Option ${oi + 1}`} value={o.name} maxLength={40} onChange={(e) => patchOption(g.key, o.key, { name: e.target.value })} />
                  <TextField label="Extra (rupees)" inputMode="decimal" value={o.price} onChange={(e) => patchOption(g.key, o.key, { price: e.target.value })} />
                  <button type="button" aria-label={`Remove option ${oi + 1} from group ${gi + 1}`}
                    onClick={() => { patchGroup(g.key, { options: g.options.filter((x) => x.key !== o.key) }); }}
                    className="inline-flex size-11 items-center justify-center rounded-lg text-stone-600 hover:bg-stone-100"><Trash2 className="size-5" aria-hidden /></button>
                </li>
              ))}
            </ul>
            <Button variant="secondary" className="mt-3" disabled={g.options.length >= MAX_OPTIONS}
              onClick={() => patchGroup(g.key, { options: [...g.options, { key: keys.current++, name: "", price: "0" }] })}>
              <Plus className="mr-1 size-4" aria-hidden />Add option
            </Button>
            {allProblems[gi]!.length > 0 && g.name.trim() !== "" && (
              <ul className="mt-3 list-disc pl-5 text-sm text-red-700">{allProblems[gi]!.map((p) => <li key={p}>{p}</li>)}</ul>
            )}
          </section>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="secondary" disabled={groups.length >= MAX_GROUPS}
          onClick={() => { setGroups((x) => [...x, { key: keys.current++, name: "", min: "0", max: "1", options: [{ key: keys.current++, name: "", price: "0" }] }]); touch(); }}>
          <Plus className="mr-1 size-4" aria-hidden />Add a group
        </Button>
        <Button disabled={busy || !valid} onClick={() => void save()}>{busy ? "Saving..." : "Save extras"}</Button>
      </div>
    </Card>
  );
}
