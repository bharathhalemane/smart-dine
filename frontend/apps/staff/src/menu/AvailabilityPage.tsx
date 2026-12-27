import type { MenuItem } from "@qr/api";
import { Alert, Card } from "@qr/ui";
import { Search, PackageCheck, PackageX, SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";
import { menu } from "../api";
import { describeError } from "../errors";
import { useHotel } from "../hotel/HotelContext";
import { useLoad } from "../hooks/useLoad";
import { ItemRow } from "./ItemRow";

export const AvailabilityPage = () => {
  const { hotel, can } = useHotel();
  const loaded = useLoad(async () => {
    const [categories, items] = await Promise.all([
      menu.visibleCategories(hotel.id), menu.visibleItems(hotel.id)
    ]);
    return { categories, items };
  }, `stock:${hotel.id}`);
  const [query, setQuery] = useState("");
  const [override, setOverride] = useState<Record<string, boolean>>({});
  const [busyId, setBusyId] = useState<string>();
  const [error, setError] = useState<unknown>();
  if (!can("TOGGLE_AVAILABILITY")) return <Alert tone="info">You do not have access to item availability.</Alert>;

  const toggle = async (item: MenuItem, available: boolean) => {
    setBusyId(item.id); setError(undefined);
    try {
      const updated = await menu.setAvailable(hotel.id, item.id, available);
      setOverride((o) => ({ ...o, [item.id]: updated.available }));
    }
    catch (err) {
      setError(err);
    } finally {
      setBusyId(undefined);
    }
  };
  const allItems = loaded.data?.items.filter((item) => item.active).map((item) => ({ ...item, available: override[item.id] ?? item.available })) ?? [];
  const availableCount = allItems.filter((item) => item.available).length;
  const soldOut = allItems.length - availableCount;
  const needle = query.trim().toLowerCase();
  const groups = useMemo(() => (loaded.data?.categories ?? []).map((category) => ({ category, items: allItems.filter((item) => item.categoryId === category.id && (!needle || item.name.toLowerCase().includes(needle))) })).filter((group) => group.items.length > 0), [loaded.data, allItems, needle]);

  return <div className="space-y-5">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="mb-1 text-sm font-semibold text-brand-700">MENU CONTROL</p>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Availability</h1>
        <p className="mt-1 max-w-2xl text-sm text-stone-600">Manage what guests can order right now. Turn an item off when it runs out.</p>
      </div>
      <label className="relative block w-full sm:w-72">
        <span className="sr-only">Search menu items</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search menu items" className="min-h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm shadow-sm outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100" />
      </label>
    </header>
    <div className="grid gap-3 sm:grid-cols-2">
      <Card className="flex items-center gap-3 !p-4">
        <span className="flex size-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
          <PackageCheck className="size-5" />
        </span>
        <div>
          <p className="text-2xl font-bold tabular-nums">{loaded.data ? availableCount : "—"}</p>
          <p className="text-xs font-semibold text-slate-500">Available items</p>
        </div>
      </Card>
      <Card className="flex items-center gap-3 !p-4">
        <span className="flex size-10 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
          <PackageX className="size-5" />
        </span>
        <div>
          <p className="text-2xl font-bold tabular-nums">{loaded.data ? soldOut : "—"}</p>
          <p className="text-xs font-semibold text-slate-500">Sold out / unavailable</p>
        </div>
      </Card>
    </div>

    {loaded.loading && <p className="text-sm text-slate-500">Loading menu availability…</p>}
    {loaded.error !== undefined && <Alert tone="error">{describeError(loaded.error)}
      <button className="underline" onClick={loaded.reload}>Try again</button>
    </Alert>}
    {error !== undefined && <Alert tone="error">{describeError(error)}</Alert>}
    {groups.length > 0 &&
      <div className="grid gap-4 xl:grid-cols-2">{groups.map(({ category, items }) =>
        <Card key={category.id} className="!p-0">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
            <div>
              <h2 className="font-bold">{category.name}</h2>
              <p className="mt-0.5 text-xs text-slate-500">{items.length} {items.length === 1 ? "item" : "items"}</p>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
              <SlidersHorizontal className="mr-1 inline size-3" /> Availability</span>
          </div>
          <ul className="divide-y divide-slate-100 px-4">{items.map((item) =>
            <ItemRow 
            key={item.id} 
            item={item} 
            canEdit={false} 
            busy={busyId === item.id} 
            onToggle={(value) => void toggle(item, value)} />)}
            </ul>
            </Card>
      )}
      </div>
    }
    {loaded.data && groups.length === 0 && 
    <Card className="py-10 text-center">
      <p className="font-semibold">No matching menu items</p>
        <p className="mt-1 text-sm text-slate-500">Try another search term.</p>
      </Card>
    }
  </div>;
};
