import {ApiError, type Diet, type MenuItem} from "@qr/api";
import { Alert, Button, Card, minorToInput, parseMoney, SelectField, TextField } from "@qr/ui";
import { ArrowLeft } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { menu } from "../api";
import { describeError, fieldError } from "../errors";
import { useHotel } from "../hotel/HotelContext";
import { useLoad } from "../hooks/useLoad";

interface Props {
    item: MenuItem | undefined;
    categories: {
        id: string;
        name: string;
        active: boolean
    }[];
    defaultCategory: string | undefined;

}

const dietChoices: { value: Diet; label: string }[] = [
    { value: "VEG", label: "Vegetarian" },
    {value: "EGG", label: "Contains egg"},
    { value: "NON_VEG", label: "Non-vegetarian" },
    {value: "VEGAN", label:"Vegan"},
]

export const ItemEditor = () => {
    const { itemId } = useParams();
    const { hotel, can } = useHotel();
    const [search] = useSearchParams();
    const categories = useLoad(() => menu.categories(hotel.id), `cats:${hotel.id}`);    
    const existing = useLoad(
        () => (itemId ? menu.item(hotel.id, itemId) : Promise.resolve(undefined)),
        `item:${itemId ?? "new"}`,
    );    

    if (!can("MANAGE_MENU")) return <Alert tone="info">You do not have access to menu management.</Alert>;
    if (categories.loading) return <p className="text-stone-600">Loading...</p>;
    if(categories.error !== undefined || existing.error !== undefined || !categories.data) {
        const error = categories.error ?? existing.error;
        const missing = error instanceof ApiError && error.status === 404;
        return <Alert tone="error">{missing ? "We could not find that item." : describeError(error)}</Alert>;
    }
    return (
        <div className="max-w-xl space-y-4">
            <Link to={`/h/${hotel.id}/menu`} className="inline-flex min-h-11 items-center gap-1 text-sm">
                <ArrowLeft className="size-4" aria-hidden />Back to menu
            </Link>
            <ItemDetails
                key={existing.data?.id ?? "new"}
                item={existing.data}
                categories={categories.data.filter((c) => c.active || c.id === existing.data?.categoryId)}
                defaultCategory={search.get("category") ?? undefined}
            />
        </div>
    );
}

const ItemDetails = ({ item, categories, defaultCategory }: Props) => {
    const { hotel } = useHotel();
    const navigate = useNavigate();
    const [categoryId, setCategoryId] = useState(item?.categoryId ?? defaultCategory ?? categories[0]?.id ?? "");
    const [name, setName] = useState(item?.name ?? "");
    const [description, setDescription] = useState(item?.description ?? "");
    const [price, setPrice] = useState(item ? minorToInput(item.priceMinor) : "");
    const [diet, setDiet] = useState<Diet | "">(item?.diet ?? "");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<unknown>();
    const [saved, setSaved] = useState(false);
    const [confirmHide, setConfirmHide] = useState(false);

    const priceMinor = parseMoney(price);
    const priceProblem = price.trim() !== "" && priceMinor === null ? "Enter an amount like 125 or 125.50" : undefined;
    
    const submit = async (e: FormEvent) => {
        e.preventDefault();
        if(priceMinor === null) return;
        setBusy(true);
        setError(undefined);
        setSaved(false);
        try {
            if (item) {
                await menu.updateItem(hotel.id, item.id, {
                    categoryId, name: name.trim(), description: description.trim(), priceMinor, ...(diet !== "" && { diet }),
                });
                setSaved(true);
            } else {
                await menu.createItem(hotel.id, {
                    categoryId, name: name.trim(), priceMinor,
                    ...(description.trim() !== "" && { description: description.trim() }),
                    ...(diet !== "" && { diet }),
                });
                navigate(`/h/${hotel.id}/menu`);
            }
        } catch (err) {
            setError(err);            
        }finally{
            setBusy(false);            
        }
    }

    const hide = async () => {
        if (!item) return;
        setBusy(true);
        setError(undefined);
        try{
            await menu.hideItem(hotel.id, item.id);
            navigate(`/h/${hotel.id}/menu`);
        }catch(err){
            setError(err);
            setBusy(false);
        }
    }
    
    const nameError = fieldError(error, "name");
    const priceError = fieldError(error, "priceMinor") ?? priceProblem;
    const fieldProblem = nameError || fieldError(error, "priceMinor") || fieldError(error, "description") || fieldError(error, "categoryId");

    if (categories.length === 0) {
        return <Alert tone="info">Add a category first, then you can add items to it.</Alert>
    }

    return (
        <>
            <Card>
                <h2 className="mb-4 text-lg font-semibold">{item ? "Item details" : "New item"}</h2>
                <form onSubmit={submit} className="space-y-4" noValidate>
                    {error !== undefined && !fieldProblem && <Alert tone="error">{describeError(error)}</Alert>}
                    {saved && <Alert tone="success">Saved.</Alert>}

                    <SelectField
                        label="Category"
                        value={categoryId}
                        onChange={(e) => setCategoryId(e.target.value)} error={fieldError(error, "categoryId")}
                    >
                        {categories.map((c) =>
                            <option key={c.id} value={c.id}>
                                {c.name}{c.active ? "" : " (hidden)"}
                            </option>)}
                    </SelectField>
                    <TextField
                        label="Item name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        maxLength={100}
                        error={nameError}
                        required
                    />
                    <TextField
                        label="Description (optional)"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        maxLength={500}
                        error={fieldError(error, "description")}
                    />
                    <div className="grid gap-4 sm:grid-cols-2">
                        <TextField
                            label="Price (rupees)"
                            inputMode="decimal"
                            value={price}
                            onChange={(e) => setPrice(e.target.value)}
                            hint="For example 125 or 125.50"
                            error={priceError}
                            required
                        />
                        <SelectField
                            label="Food type"
                            value={diet}
                            onChange={(e) => setDiet(e.target.value as Diet | "")}
                        >
                            <option value="">Not set</option>
                            {dietChoices.map((d) =>
                                <option key={d.value} value={d.value}>{d.label}</option>
                            )}
                        </SelectField>
                    </div>
                    <Button type="submit" block disabled={busy || name.trim() === "" || priceMinor === null || categoryId === ""}>{busy ? "Saving..." : item ? "Save changes" : " Add item"}</Button>
                </form>
            </Card>

            {item && (
                <Card>
                    <h2 className="mb-1 text-lg font-semibold">Hide this item</h2>
                    <p className="mb-3 text-sm text-stone-600">Customers stop seeing it. Past orders keep it, and you can restore it any time from the menu.</p>
                    {!confirmHide ? (
                        <Button variant="secondary" onClick={() => setConfirmHide(true)}>Hide item</Button>
                    
                    ) : (
                        <div className="flex gap-2">
                            <Button variant="danger" disabled={busy} onClick={() => void hide()}>{busy ? "Working..." : "Yes, hide it"}</Button>
                            <Button variant="secondary" onClick={() => setConfirmHide(false)}>Cancel</Button>
                        </div>
                    )}
                </Card>
            )}
        </>
    );
}