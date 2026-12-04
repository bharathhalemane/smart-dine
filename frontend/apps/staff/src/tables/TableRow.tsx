import type { DiningTable } from "@qr/api";
import { Alert, Badge, Button, buttonStyles } from "@qr/ui";
import { useState } from "react";
import { Link } from "react-router-dom";
import { tables } from "../api";
import { describeError } from "../errors";
import { useHotel } from "../hotel/HotelContext";
import { TableForm } from "./TableForm";


export const TableRow = ({ table, onChanged }: { table: DiningTable, onChanged: () => void }) => {
    const { hotel } = useHotel();
    const [mode, setMode] = useState<"view" | "edit" | "confirm">("view");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<unknown>();

    const run = async (action: () => Promise<unknown>) => {
        setBusy(true);
        setError(undefined);
        try {
            await action();
            setMode("view");
            onChanged();
        } catch (err) {
            setError(err);
        } finally {
            setBusy(false);
        }
    }
    return (
        <li className="py-4">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <div>
                    <p className="font-medium">
                        Table {table.number}
                        {!table.active && <span className="ml-2 align-middle">
                            <Badge tone="warning">Deactivated</Badge>
                        </span>}
                    </p>

                    <p className="text-sm text-stone-600">{table.capacity} seats {table.section ? `, ${table.section}` : ""}</p>
                </div>
                {mode === "view" && (
                    <div className="flex flex-wrap gap-2">
                        {table.active ? (
                            <>
                                <Link to={table.id} className={buttonStyles({ variant: "secondary" })}>QR code</Link>
                                <Button variant="secondary" onClick={() => setMode("edit")}>Edit</Button>
                                <Button variant="secondary" onClick={() => setMode("confirm")}>Deactivate</Button>
                            </>
                        ) : (<>
                            <Button variant="secondary" disabled={busy} onClick={() => void run(() => tables.update(hotel.id, table.id, { active: true }))}>Reactivate</Button>
                        </>)}
                    </div>
                )}
            </div>
            {error !== undefined && <Alert tone="error" className="mt-3">{describeError(error)}</Alert>}

            {mode === "edit" && (
                <div className="mt-3">
                    <TableForm
                        initial={table}
                        submitLabel="Save changes"
                        onCancel={() => setMode("view")}
                        onSubmit={async (v) => {
                            await tables.update(hotel.id, table.id, { number: v.number, capacity: v.capacity, section: v.section });
                            setMode("view");
                            onChanged();
                        }}
                    />
                </div>
            )}

            {mode === "confirm" && (
                <div className="mt-3 space-y-3">
                    <Alert tone="info">
                        Table {table.number} will stop taking orders and its QR code will stop working. Past orders are kept. You can reactivate it later, but you will need to print a new QR code.
                    </Alert>
                    <div className="flex gap-2">
                        <Button variant="danger" disabled={busy} onClick={() => void run(() => tables.deactivate(hotel.id, table.id))}>{busy ? "Working..." : "Yes, deactivate"}</Button>
                        <Button variant="secondary" onClick={() => setMode("view")}>Cancel</Button>
                    </div>
                </div>
            )}
        </li>
    );
}