import type { MenuCategory } from "@qr/api";
import { Alert, Button, TextField } from "@qr/ui";
import { useState, type FormEvent } from "react";
import { describeError, fieldError } from "../errors";

interface Props {
    initial?: MenuCategory;
    submitLabel: string;
    onSubmit: (values: { name: string; description: string }) => Promise<void>;
    onCancel?: () => void;
}

export const CategoryForm = ({ initial, submitLabel, onSubmit, onCancel }: Props) => {
    const [name, setName] = useState(initial?.name ?? "");
    const [description, setDescription] = useState(initial?.description ?? "");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<unknown>();

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setError(undefined);
        try {
            await onSubmit({ name: name.trim(), description: description.trim() });
            if (!initial) {
                setName("");
                setDescription("");
            }            
        } catch (err) {
            setError(err);
        } finally {
            setBusy(false);
        }
    }

    const nameError = fieldError(error, "name");
    const descError = fieldError(error, "description");
    return (
        <form onSubmit={submit} className="space-y-4" noValidate>
            {error !== undefined && !nameError && !descError && <Alert tone="error">{describeError(error)}</Alert>}
            <TextField
                label="Category name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={60}
                hint="For example Starters or Desserts"
                error={nameError}
                required
            />
            <TextField 
                label="Description (optional)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={300}
                error={descError}
            />
            <div className="flex gap-2">
                <Button type="submit" disabled={busy || name.trim() === ""}>
                    {busy ? "Saving...": submitLabel}
                </Button>
                {onCancel && <Button variant="secondary" onClick={onCancel}>Cancel</Button>}
            </div>
        </form>
    );
}