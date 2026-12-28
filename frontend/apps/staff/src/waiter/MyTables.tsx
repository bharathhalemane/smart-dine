import type { WaiterAssignment } from "@qr/api";
import {Alert, Badge, Button, Card} from "@qr/ui";
import { useState } from "react";
import { waiter } from "../api";
import { describeError } from "../errors";
import { useHotel } from "../hotel/HotelContext";
import { useLoad } from "../hooks/useLoad";
import { useRefreshEvery } from "../hooks/useRefreshEvery";

export const MyTables = ({ myUserId }: { myUserId: string }) => {
    const { hotel } = useHotel();
    const loaded = useLoad(() => waiter.assignments(hotel.id),
        `assignments:${hotel.id}`);
    useRefreshEvery(loaded.reload, 15_000);
    const [busy, setBusy] = useState<string>();
    const [failure, setFailure] = useState<unknown>();

    const run = async (tableId: string, action: () => Promise<unknown>) => {
        setBusy(tableId);
        setFailure(undefined);
        try {
            await action();
        } catch (err) {
            setFailure(err);
        } finally {
            setBusy(undefined);
            loaded.reload();
        }
    };

    const rows: WaiterAssignment[] = [...(loaded.data ?? [])].sort((a, b) => {
        const rank = (r: WaiterAssignment) => (r.waiterUserId === myUserId ? 0 : r.waiterUserId === null ? 1 : 2);
        return rank(a) - rank(b);
    });

    const mine = rows.filter((r) => r.waiterUserId === myUserId).length;

    return (
        <div className="space-y-3">
            {loaded.data && <p className="text-sm text-slate-600">{mine === 0 ? "You are not looking after any table yet." : `You look after ${mine} ${mine === 1 ? "table" : "tables"}.`}</p>}
            {failure !== undefined && <Alert tone="error">{describeError(failure)}</Alert>}
            {loaded.error !== undefined && !loaded.data && <Alert tone="error">{describeError(failure)}</Alert>}
            {loaded.loading && <p className="text-sm text-slate-500">Loading tables...</p>}
            <ul className="space-y-2">
                {rows.map((row) => {
                    const isMine = row.waiterUserId === myUserId;
                    const free = row.waiterUserId === null;
                    return (
                        <li key={row.tableId}>
                            <Card className="flex items-center justify-between gap-3 !py-3">
                                <div className="min-w-0">
                                    <p className="font-bold">Table {row.tableNumber}</p>
                                    <p className="truncate text-xs text-slate-500">{row.section ?? "No section"}</p>
                                </div>
                                <div className="flex shrink-0 items-center gap-2">
                                    {isMine && <Badge tone="success">Yours</Badge>}
                                    {!isMine && !free && <Badge>{row.waiterName ?? "A colleague"}</Badge>}
                                    {free && <Button loading={busy === row.tableId} onClick={() => void run(row.tableId, () => waiter.claim(hotel.id, row.tableId))}>Take table</Button>}
                                    {isMine && <Button variant="secondary" loading={busy === row.tableId} onClick={() => void run(row.tableId, () => waiter.release(hotel.id, row.tableId))}>Give up</Button>}
                                </div>
                            </Card>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
};