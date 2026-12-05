import type { MenuItem } from "@qr/api";
import { Alert, Card } from "@qr/ui";
import {Search} from "lucide-react";
import { useState } from "react";
import { menu } from "../api";
import { describeError } from "../errors";
import { useHotel } from "../hotel/HotelContext";
import { useLoad } from "../hooks/useLoad";
import { ItemRow } from "./ItemRow";

export const AvailabilityPage = () => {
    const { hotel, can } = useHotel();
    const loaded = useLoad(async () => {
        const [categories, items] = await Promise.all([
            menu.visibleCategories(hotel.id),
            menu.visibleItems(hotel.id)
        ]);
        return { categories, items };
    }, `stock:${hotel.id}`);
    const [query, setQuery] = useState("");
    const [override, setOverride] = useState<Record<string, boolean>>({});
    const [busyId, setBusyId] = useState<string>();
    const [error, setError] = useState<unknown>();

    if (!can("TOGGLE_AVAILABILITY")) return <Alert tone="info">You do not have access to item availability.</Alert>;

    const toggle = async (item: MenuItem, available: boolean) => {
        setBusyId(item.id);
        setError(undefined);
        try{
            const updated = await menu.setAvailable(hotel.id, item.id, available);
            setOverride((o) => ({ ...o, [item.id]: updated.available }));
        }catch(err){
            setError(err);
        }finally{
            setBusyId(undefined);
        }
    }

    const needle = query.trim().toLowerCase();
    const categories = loaded.data?.categories ?? [];
    const visibleItems = (loaded.data?.items ?? [])
        .filter((i) => i.active)
        .map((i) => ({ ...i, available: override[i.id] ?? i.available }))
        .filter((i) => needle === "" || i.name.toLowerCase().includes(needle));
    const soldOut = (loaded.data?.items ?? []).filter((i) => !(override[i.id] ?? i.available)).length;

    return (
        <div className="max-w-2xl space-y-4">
            <Card>
                <h2 className="text-lg font-semibold">Availability</h2>
                <p className="text-sm text-stone-600">Switch an item off when it runs out. Customers cannot order it until you switch it back on.</p>
                {loaded.data && <p className="mt-2 text-sm font-medium">{soldOut === 0 ? "Everything is available." : `${soldOut} sold out`}</p>}
                <label className="relative mt-3 block">
                    <span className="sr-only">Search items</span>
                    <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-stone-400" aria-hidden />
                    <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search items" className="block min-h-11 w-full rounded-lg border border-stone-300 bg-white pl-10 pr-3 text-base focus:outline-2 focus:outline-brand-600" />
                </label>
                {loaded.loading && <p className="mt-3 text-stone-600">Loading...</p>}
                {loaded.error !== undefined && (
                    <Alert tone="error" className="mt-3">
                        {describeError(error)} <button className="underline" onClick={loaded.reload}>Try again</button>
                    </Alert>
                )}
                {error !== undefined && <Alert tone="error" className="mt-3">{describeError(error)}</Alert>}
            </Card>
            
            {categories.map((c) => {
                const list = visibleItems.filter((i) => i.categoryId === c.id);
                if (list.length === 0) return null;
                return (
                    <Card key={c.id}>
                        <h3 className="text-base font-semibold">{c.name}</h3>
                        <ul className="mt-1 divide-y divide-stone-200">
                            {list.map((i) => (
                                <ItemRow key={i.id} item={i} canEdit={false} busy={busyId === i.id} onToggle={(v) => void toggle(i, v)} />
                            ))}
                        </ul>
                    </Card>
                );
            })}
            {loaded.data && visibleItems.length === 0 && <p className="text-sm text-stone-600">No items found.</p>}
        </div>
    );
}