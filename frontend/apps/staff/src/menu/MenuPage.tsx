import type { MenuCategory, MenuItem } from "@qr/api";
import { Alert, Badge, Button, buttonStyles, Card } from "@qr/ui";
import { ChevronDown, ChevronUp, EyeOff, Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { menu } from "../api";
import { describeError } from "../errors";
import { useHotel } from "../hotel/HotelContext";
import { useLoad } from "../hooks/useLoad";
import { CategoryForm } from "./CategoryForm";
import { ItemRow } from "./ItemRow";

const IconButton = ({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) => {
    return (
        <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled} className="inline-flex size-11 items-center justify-center rounded-lg text-stone-600 hover:bg-stone-100 disabled:opacity-40">
            {children}
        </button>
    );
}

export const MenuPage = () => {
    const { hotel, can } = useHotel();
    const loaded = useLoad(async () => {
        const [categories, items] = await Promise.all([
            menu.categories(hotel.id), menu.items(hotel.id)
        ]);
        return { categories, items };
    }, `menu:${hotel.id}`);
    const [adding, setAdding] = useState(false);
    const [editing, setEditing] = useState<string>();
    const [error, setError] = useState<unknown>();
    const [busy, setBusy] = useState(false);
    const toggleAllowed = can("TOGGLE_AVAILABILITY");

    if (!can("MANAGE_MENU")) return <Alert tone="info">You do not have access to menu management.</Alert>
    
    const run = async (action: () => Promise<unknown>) => {
        setBusy(true);
        setError(undefined);
        try {
            await action();
            loaded.reload();
        } catch (err) {
            setError(err);
        } finally {
            setBusy(false);
        }
    }

    const all = loaded.data?.categories ?? [];
    const shown = all.filter((c) => c.active);
    const hidden = all.filter((c) => !c.active);
    const itemsOf = (c: MenuCategory): MenuItem[] => loaded.data?.items.filter((i) => i.categoryId === c.id) ?? [];

    const move = (category: MenuCategory, direction: -1 | 1) => {
        const ids = all.map((c) => c.id);
        const from = ids.indexOf(category.id);
        let to = from + direction;
        while (to >= 0 && to < all.length && !all[to]!.active) to += direction;
        if (to < 0 || to >= all.length) return;
        [ids[from], ids[to]] = [ids[to]!, ids[from]!];
        void run(() => menu.reorderCategories(hotel.id, ids));
    }

    return (
        <div className="space-y-4">
            <Card>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-lg font-semibold">Menu</h2>
                    <div className="flex flex-wrap gap-2">
                        <Button variant="secondary" onClick={() => setAdding((v) => !v)}>
                            <Plus className="mr-1 size-4" aria-hidden />New category
                        </Button>
                        {shown.length > 0 && <Link to="items/new" className={buttonStyles()}><Plus className="mr-1 size-4" aria-hidden />Add item</Link>}
                    </div>
                </div>
                {adding && (
                    <div className="mt-4">
                        <CategoryForm
                            submitLabel="Add category"
                            onCancel={() => setAdding(false)}
                            onSubmit={async (v) => {
                                await menu.createCategory(hotel.id, { name: v.name, ...(v.description !== "" && { description: v.description }) });
                                setAdding(false);
                                loaded.reload();
                            }}
                        />
                    </div>
                )}
                {loaded.loading && <p className="mt-3 text-stone-600">Loading...</p>}
                {loaded.error !== undefined && (
                    <Alert tone="error" className="mt-3">
                        {describeError(error)} <button className="underline" onClick={loaded.reload}>Try again</button>
                    </Alert>
                )}
                {error !== undefined && <Alert tone="error" className="mt-3">{describeError(error)}</Alert>}
                {loaded.data && all.length === 0 && !adding && (
                    <p className="mt-3 text-sm text-stone-600">Your menu is empty. Start by adding a category such as Starters, then add items to it.</p>
                )}
            </Card>

           <div className="grid gap-4 xl:grid-cols-3">
             {shown.map((c, index) => (
                <Card key={c.id}>
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
                        <div className="">
                            <h3 className="font-bold">{c.name}</h3>
                            {c.description && <p className="text-sm text-stone-600">{c.description}</p>}
                        </div>
                        <div className="">
                            <IconButton label={`Move ${c.name} up`} disabled={busy || index == 0} onClick={() => move(c, -1)}>
                                <ChevronUp className="size-5" aria-hidden />
                            </IconButton>
                            <IconButton label={`Move ${c.name} down`} disabled={busy || index === shown.length - 1} onClick={() => move(c, 1)}>
                                <ChevronDown className="size-5" aria-hidden />
                            </IconButton>
                            <IconButton label={`Edit ${c.name} category`} onClick={() => setEditing(editing === c.id ? undefined : c.id)}>
                                <Pencil className="size-4" aria-hidden />
                            </IconButton>
                            <IconButton label={`Hide ${c.name} category`} disabled={busy} onClick={() => void run(() => menu.hideCategory(hotel.id, c.id))}>
                                <EyeOff className="size-4" aria-hidden />
                            </IconButton>
                        </div>
                    </div>
                    {editing === c.id && (
                        <div className="mt-3">
                            <CategoryForm
                                initial={c}
                                submitLabel="Save category"
                                onCancel={() => setEditing(undefined)}
                                onSubmit={async (v) => {
                                    await menu.updateCategory(hotel.id, c.id, { name: v.name, description: v.description });
                                    setEditing(undefined);
                                    loaded.reload();
                                }}
                            />
                        </div>
                    )}
                    <ul className="mt-2 divide-y divide-stone-200">
                        {itemsOf(c).map((item) => (
                            <ItemRow
                                key={item.id}
                                item={item}
                                canEdit busy={busy}
                                {...(toggleAllowed && { onToggle: (available: boolean) => void run(() => menu.setAvailable(hotel.id, item.id, available)) })}
                                onRestore={() => void run(() => menu.updateItem(hotel.id, item.id, {active: true}))}
                            />
                        ))}
                    </ul>
                    {itemsOf(c).length === 0 && <p className="mt-2 text-sm text-stone-500">No items yet.</p>}
                    <Link to={`items/new?category=${c.id}`} className="mt-2 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-brand-700"><Plus className="size-4" aria-hidden />Add an item to {c.name}</Link>
                </Card>
            ))}
           </div>

            {hidden.length > 0 && (
                <Card>
                    <h2 className="text-lg font-semibold">Hidden categories</h2>
                    <p className="text-sm text-stone-600">Customers do not see these or the items in them.</p>
                    <ul className="mt-2 divide-y divide-stone-200">
                        {hidden.map((c) => (
                            <li className="flex items-center justify-between gap-3 py-3" key={c.id}>
                                <span className="flex items-center gap-2 font-medium">{c.name} <Badge tone="warning">Hidden</Badge></span>
                                <Button variant="secondary" disabled={busy} onClick={() => void run(() => menu.updateCategory(hotel.id, c.id, { active: true }))}>Restore</Button>
                            </li>
                        ))}
                    </ul>
                </Card>
            )}
        </div>
    );
}