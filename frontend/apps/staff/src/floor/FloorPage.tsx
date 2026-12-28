import type { FloorTable, TableState } from "@qr/api";
import { Alert, Badge, Card, cn } from "@qr/ui";
import { ChevronRight, Receipt } from "lucide-react";
import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { floor } from "../api";
import { describeError } from "../errors";
import { useHotel } from "../hotel/HotelContext";
import { useLoad } from "../hooks/useLoad";

const stateLabel: Record<TableState, string> = { FREE: "Free", OCCUPIED: "Occupied", BILL_REQUESTED: "Bill requested" };
const stateTone = { FREE: "neutral", OCCUPIED: "warning", BILL_REQUESTED: "danger" } as const;

const bySection = (list: FloorTable[]): [string, FloorTable[]][] => {
  const groups = new Map<string, FloorTable[]>();
  for (const table of list) {
    const key = table.section ?? "";
    groups.set(key, [...(groups.get(key) ?? []), table]);
  }
  return [...groups.entries()].sort(([a], [b]) => (a === "" ? -1 : b === "" ? 1 : a.localeCompare(b)));
};

const since = (iso: string | null) =>
  iso ? new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }) : "";

/** Every table with its state. Tap a table that has guests to see and settle its bill. */
export const FloorPage = () => {
  const { hotel, can } = useHotel();
  const loaded = useLoad(() => floor.floor(hotel.id), `floor:${hotel.id}`);

  // keep the floor fresh without a reload
  const reload = useRef(loaded.reload);
  reload.current = loaded.reload;
  useEffect(() => {
    const timer = window.setInterval(() => reload.current(), 10_000);
    return () => window.clearInterval(timer);
  }, []);

  if (!can("TAKE_PAYMENT") && !can("DELIVER_ORDERS")) {
    return <Alert tone="info">You do not have access to table bills.</Alert>;
  }

  const tables = loaded.data ?? [];
  const busy = tables.filter((table) => table.state !== "FREE").length;

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Tables &amp; bills</h1>
        <p className="mt-1 text-sm text-slate-600">
          {loaded.data ? `${busy} of ${tables.length} tables have guests.` : "Open a table to see its bill and take payment."}
        </p>
      </header>

      {loaded.loading && <p className="text-sm text-slate-500">Loading tables…</p>}
      {loaded.error !== undefined && (
        <Alert tone="error">
          {describeError(loaded.error)} <button className="underline" onClick={loaded.reload}>Try again</button>
        </Alert>
      )}
      {loaded.data && tables.length === 0 && (
        <Card className="py-10 text-center">
          <p className="font-semibold">No tables yet</p>
          <p className="mt-1 text-sm text-slate-500">Add tables under Tables, then guests can scan their QR codes.</p>
        </Card>
      )}

      {bySection(tables).map(([section, list]) => (
        <section key={section || "none"} aria-label={section || "Tables"}>
          {(section || bySection(tables).length > 1) && (
            <h2 className="mb-2 text-sm font-bold text-slate-500">{section || "No section"}</h2>
          )}
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((table) => {
              const content = (
                <>
                  <div className="min-w-0">
                    <p className="text-lg font-bold">Table {table.number}</p>
                    <p className="text-xs text-slate-500">
                      {table.state === "FREE" ? `${table.capacity} seats` : `Since ${since(table.sessionOpenedAt)}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={stateTone[table.state]}>{stateLabel[table.state]}</Badge>
                    {table.sessionId && <ChevronRight className="size-4 text-slate-400" aria-hidden />}
                  </div>
                </>
              );
              const box = "flex min-h-16 items-center justify-between gap-3 rounded-2xl border bg-white p-4 shadow-card";
              return (
                <li key={table.tableId}>
                  {table.sessionId ? (
                    <Link
                      to={table.sessionId}
                      aria-label={`Table ${table.number} bill`}
                      className={cn(box, "border-slate-200 transition hover:border-brand-600")}
                    >
                      {content}
                    </Link>
                  ) : (
                    <div className={cn(box, "border-slate-100 opacity-70")}>{content}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {busy > 0 && (
        <p className="flex items-center gap-1.5 text-xs text-slate-400">
          <Receipt className="size-3.5" aria-hidden /> This list refreshes every few seconds.
        </p>
      )}
    </div>
  );
};
