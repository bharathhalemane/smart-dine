import type { DiningTable } from "@qr/api";
import { Alert, buttonStyles, Card } from "@qr/ui";
import { Link } from "react-router-dom";
import { tables } from "../api";
import { describeError } from "../errors";
import { useHotel } from "../hotel/HotelContext";
import { useLoad } from "../hooks/useLoad";
import { TableForm } from "./TableForm";
import { TableRow } from "./TableRow";

const bySection = (list: DiningTable[]): [string, DiningTable[]][] => {
    const groups = new Map<string, DiningTable[]>();
    for (const t of list) {
        const key = t.section ?? "";
        groups.set(key, [...(groups.get(key) ?? []), t]);
    }

    return [...groups.entries()].sort(([a], [b]) => (a === "" ? -1 : b === "" ? 1 : a.localeCompare(b)));
}

export const TablesPage = () => {
    const { hotel, can } = useHotel();
    const loaded = useLoad(() => tables.list(hotel.id), `tables:${hotel.id}`);

    if (!can("MANAGE_TABLES")) return <Alert tone="info">You do not have access to table management.</Alert>;

    const active = loaded.data?.filter((t) => t.active) ?? [];
    const inactive = loaded.data?.filter((t) => !t.active) ?? [];
    
    return (
        <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
            <div className="space-y-4">
                <Card>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2 className="text-lg font-semibold">Tables</h2>
                        {active.length > 0 && (
                            <Link to="qr-sheet" className={buttonStyles({ variant: "secondary" })}>Print QR codes</Link>
                        )}
                    </div>
                    {loaded.loading && <p className="mt-3 text-stone-600">Loading...</p>}
                    {loaded.error !== undefined && (
                        <Alert tone="error" className="mt-3">
                            {describeError(loaded.error)}
                            <button className="underline" onClick={loaded.reload}>Try again</button>
                        </Alert>
                    )}
                    {loaded.data && active.length === 0 && <p className="mt-3 text-sm text-stone-600">No tables yet. Add your first one.</p>}
                    {bySection(active).map(([section, list]) => (
                        <section key={section || "none"} className="mt-4">
                            {(section !== "" || bySection(active).length > 1) && (
                                <h3 className="text-sm font-semibold uppercase tracking-wide text-stone-500">{section || "No section"}</h3>
                            )}
                            <ul className="divide-y divide-stone-200">
                                {list.map((t) => <TableRow key={t.id} table={t} onChanged={loaded.reload} />)}
                            </ul>
                        </section>
                    ))}
                </Card>
                {inactive.length > 0 && (
                    <Card>
                        <h2 className="text-lg font-semibold">Deactivated</h2>
                        <ul className="divide-y divide-stone-200">
                            {inactive.map((t) => <TableRow key={t.id} table={t} onChanged={loaded.reload} />)}
                        </ul>
                    </Card>
                )}
            </div>
            <Card className="h-fit">
                <h2 className="mb-4 text-lg font-semibold">Add a table</h2>
                <TableForm
                    submitLabel="Add table"
                    onSubmit={async (v) => {
                        await tables.create(
                            hotel.id,
                            {
                                number: v.number,
                                capacity: v.capacity,
                                ...(v.section !== "" && {
                                    section: v.section
                                })
                            });
                        loaded.reload();
                    }}
                />
            </Card>
        </div>
    );
}