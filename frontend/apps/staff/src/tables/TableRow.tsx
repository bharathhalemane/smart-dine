import type { DiningTable } from "@qr/api";
import { Alert, Badge, Button, buttonStyles } from "@qr/ui";
import { Armchair, QrCode, Pencil, Power } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { tables } from "../api";
import { describeError } from "../errors";
import { useHotel } from "../hotel/HotelContext";
import { TableForm } from "./TableForm";

export const TableRow = ({ table, onChanged }: { table: DiningTable; onChanged: () => void }) => {
  const { hotel } = useHotel();
  const [mode, setMode] = useState<"view" | "edit" | "confirm">("view");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const run = async (action: () => Promise<unknown>) => { setBusy(true); setError(undefined); try { await action(); setMode("view"); onChanged(); } catch (err) { setError(err); } finally { setBusy(false); } };
  return <li className="py-3.5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${table.active ? "bg-sky-50 text-brand-700" : "bg-slate-100 text-slate-400"}`}>
          <Armchair className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="font-bold text-slate-800">Table {table.number} {!table.active && <span className="ml-1 align-middle"><Badge tone="warning">Deactivated</Badge>
          </span>}</p>
          <p className="mt-0.5 text-xs text-slate-500">
            {table.capacity} seats{table.section ? ` · ${table.section}` : ""}
          </p>
        </div>
      </div>
      {mode === "view" && 
      <div className="flex flex-wrap gap-1.5">
          {table.active ? <>
            <Link to={table.id} className={buttonStyles({ variant: "secondary", className: "min-h-9 rounded-lg px-3 py-1.5 text-xs" })}>
              <QrCode className="size-3.5" /> QR code</Link>
            <Button
              className="min-h-9 rounded-lg px-3 py-1.5 text-xs"
              variant="secondary" 
              onClick={() => setMode("edit")}>
              <Pencil className="size-3.5" /> Edit</Button>
            <Button className="min-h-9 rounded-lg px-3 py-1.5 text-xs"
              variant="secondary"
              onClick={() => setMode("confirm")}>
              <Power className="size-3.5" /> Deactivate</Button>
          </> : 
            <Button
              className="min-h-9 rounded-lg px-3 py-1.5 text-xs" 
              variant="secondary" 
              disabled={busy} 
              onClick={() => void run(() => tables.update(hotel.id, table.id, { active: true }))}>Reactivate</Button>
              }
        </div>
      }
    </div>
    {error !== undefined && <Alert tone="error" className="mt-3">{describeError(error)}</Alert>}
    {mode === "edit" && 
    <div className="mt-3 rounded-xl bg-slate-50 p-3">
        <TableForm initial={table} submitLabel="Save changes" onCancel={() => setMode("view")} onSubmit={async (value) => { await tables.update(hotel.id, table.id, { number: value.number, capacity: value.capacity, section: value.section }); setMode("view"); onChanged(); }} />
        </div>
    }
    {mode === "confirm" && <div className="mt-3 space-y-3 rounded-xl bg-amber-50 p-3">
      <Alert tone="info">Table {table.number} will stop taking orders and its QR code will stop working. Past orders are kept. You can reactivate it later, but you will need to print a new QR code.</Alert>
      <div className="flex gap-2">
        <Button variant="danger" disabled={busy} onClick={() => void run(() => tables.deactivate(hotel.id, table.id))}>{busy ? "Working..." : "Yes, deactivate"}</Button>
        <Button variant="secondary" onClick={() => setMode("view")}>Cancel</Button>
      </div>
    </div>
    }
  </li>;
};
