import type { DiningTable } from "@qr/api";
import { Alert, buttonStyles, Card } from "@qr/ui";
import { Armchair, QrCode, Table2 } from "lucide-react";
import { Link } from "react-router-dom";
import { tables } from "../api";
import { describeError } from "../errors";
import { useHotel } from "../hotel/HotelContext";
import { useLoad } from "../hooks/useLoad";
import { TableForm } from "./TableForm";
import { TableRow } from "./TableRow";

const bySection = (list: DiningTable[]): [string, DiningTable[]][] => {
  const groups = new Map<string, DiningTable[]>();
  for (const table of list) { const key = table.section ?? ""; groups.set(key, [...(groups.get(key) ?? []), table]); }
  return [...groups.entries()].sort(([a], [b]) => a === "" ? -1 : b === "" ? 1 : a.localeCompare(b));
};
export const TablesPage = () => {
  const { hotel, can } = useHotel();
  const loaded = useLoad(() => tables.list(hotel.id), `tables:${hotel.id}`);
  if (!can("MANAGE_TABLES")) return <Alert tone="info">You do not have access to table management.</Alert>;
  const active = loaded.data?.filter((table) => table.active) ?? [];
  const inactive = loaded.data?.filter((table) => !table.active) ?? [];
  const sections = bySection(active);
  const seats = active.reduce((sum, table) => sum + table.capacity, 0);
  return <div className="space-y-5">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="mb-1 text-sm font-semibold text-brand-700">FLOOR MANAGEMENT</p>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Tables</h1>
        <p className="mt-1 text-sm text-slate-600">Manage dine-in seating, table sections and guest QR codes.</p>
      </div>
      {active.length > 0 &&
        <Link to="qr-sheet" className={buttonStyles({ variant: "secondary" })}>
          <QrCode className="size-4" /> Print QR codes
        </Link>
      }
    </header>
    <div className="grid gap-3 sm:grid-cols-3">
      <Card className="flex items-center gap-3 !p-4">
        <span className="flex size-10 items-center justify-center rounded-xl bg-sky-50 text-brand-700">
          <Table2 className="size-5" />
        </span>
        <div>
          <p className="text-2xl font-bold tabular-nums">{loaded.data ? active.length : "—"}</p>
          <p className="text-xs font-semibold text-slate-500">Active tables</p>
        </div>
      </Card>
      <Card className="flex items-center gap-3 !p-4">
        <span className="flex size-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
          <Armchair className="size-5" />
        </span>
        <div>
          <p className="text-2xl font-bold tabular-nums">{loaded.data ? seats : "—"}</p>
          <p className="text-xs font-semibold text-slate-500">Total seats</p>
        </div>
      </Card>
      <Card className="flex items-center gap-3 !p-4">
        <span className="flex size-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
          <QrCode className="size-5" />
        </span>
        <div>
          <p className="text-2xl font-bold tabular-nums">{loaded.data ? sections.length : "—"}</p>
          <p className="text-xs font-semibold text-slate-500">Sections</p>
        </div>
      </Card>
    </div>
    {loaded.loading && <p className="text-sm text-slate-500">Loading tables…</p>}
    {loaded.error !== undefined &&
      <Alert tone="error">{describeError(loaded.error)}
        <button className="underline" onClick={loaded.reload}>Try again</button>
      </Alert>
    }
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(290px,0.8fr)]">
      <div className="space-y-4">
        <Card className="!p-0">
          <div className="border-b border-slate-100 px-4 py-4 sm:px-5">
            <h2 className="text-lg font-bold">Dining areas</h2>
            <p className="mt-1 text-xs text-slate-500">{active.length} active {active.length === 1 ? "table" : "tables"} · grouped by section</p>
          </div>
          {loaded.data && active.length === 0 &&
            <p className="px-5 py-8 text-sm text-slate-500">No tables yet. Add your first table.</p>
          }
          {sections.map(([section, list]) =>
            <section key={section || "none"} className="px-4 py-2 sm:px-5">
              <div className="flex items-center justify-between border-b border-slate-100 py-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">{section || "No section"}</h3>
                <span className="text-xs text-slate-400">{list.length} tables</span>
              </div>
              <ul className="divide-y divide-slate-100">
                {list.map((table) =>
                  <TableRow key={table.id} table={table} onChanged={loaded.reload} />
                )}
              </ul>
            </section>
          )}
        </Card>
        {inactive.length > 0 &&
          <Card className="!p-0">
            <div className="border-b border-slate-100 px-4 py-3">
              <h2 className="font-bold">Deactivated tables</h2>
              <p className="text-xs text-slate-500">These QR codes are currently disabled.</p>
            </div>
            <ul className="divide-y divide-slate-100 px-4">
              {inactive.map((table) => <TableRow key={table.id} table={table} onChanged={loaded.reload} />)}
            </ul>
          </Card>
        }
      </div>
      <Card className="sticky top-4 !p-4">
        <div className="mb-4">
          <span className="mb-2 flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <Table2 className="size-5" />
          </span>
          <h2 className="text-lg font-bold">Add a table</h2>
          <p className="mt-1 text-sm text-slate-500">Create a seating spot and generate its guest QR code.</p>
        </div>
        <TableForm submitLabel="Add table"
          onSubmit={async (value) => {
            await tables.create(hotel.id, {
              number: value.number,
              capacity: value.capacity,
              ...(value.section !== "" && { section: value.section })
            }); loaded.reload();
          }} />
      </Card>
    </div>
  </div>
}