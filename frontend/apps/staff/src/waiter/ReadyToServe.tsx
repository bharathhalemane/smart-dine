import type { WaiterScope, WaiterTask } from "@qr/api";
import { Alert, Badge, Button, Card } from "@qr/ui";
import { waiter } from "../api";
import { useHotel } from "../hotel/HotelContext";
import { useState } from "react";
import { describeError } from "../errors";


interface Props {
    tasks: WaiterTask[] | undefined;
    scope: WaiterScope;
    onScope: (s: WaiterScope) => void;
    loading: boolean;
    error: unknown;
    reload: () => void;
}

export const waited = (seconds: number): string => (seconds < 60 ? "Just ready" : `${Math.floor(seconds / 60)} min`);
const tone = (seconds: number) => (seconds >= 600 ? "danger" : seconds >= 300 ? "warning" : "neutral");

export const ReadyToServe = ({ tasks, scope, onScope, loading, error, reload }: Props) => {
    
    const { hotel, can } = useHotel();
    const [busy, setBusy] = useState<string>();
    const [failure, setFailure] = useState<unknown>();

    const run = async (orderId: string, action: () => Promise<unknown>) => {
        setBusy(orderId);
        setFailure(undefined);
        try {
            await action();
        } catch (err) {
            setFailure(err);
        } finally {
            setBusy(undefined);
            reload();
        }
    };

    return (<div className="space-y-3">
        <div className="flex gap-1 rounded-xl bg-slate-100 p-1 text-sm font-semibold"
            role="group" aria-label="Which orders">
            {(["mine", "all"] as const).map((s) => (
                <button
                    key={s}
                    type="button"
                    aria-pressed={scope === s}
                    onClick={() => onScope(s)}
                    className={`min-h-10 flex-1 rounded-lg px-3 ${scope === s ? "bg-white shadow-sm" : "text-slate-500"}`}
                >{s === "mine" ? "My tables" : "Everyone's"}</button>
            ))}
        </div>
        {failure !== undefined && <Alert tone="error">{describeError(failure)}</Alert>}
        {error !== undefined && !tasks && <Alert>{describeError(error)}<button className="underline" onClick={reload}>Try again</button></Alert>}
        {loading && !tasks && <p className="text-sm text-slate-500">Loading orders...</p>}
        {tasks && tasks.length === 0 && (
            <Card className="py-10 text-center">
                <p className="font-semibold">Nothing to serve right now</p>
                <p className="mt-1 text-sm text-slate-500">Orders appear here the moment the kitchen marks them ready.</p>
            </Card>
        )}
        {tasks?.map((task) => {
            const carriedByOther = task.pickedUpByUserId !== null && !task.carriedByMe;
            const isBusy = busy === task.orderId;
            return (
                <Card key={task.orderId} className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                            <h3 className="text-lg font-bold">Table {task.tableNumber}</h3>
                            <p className="text-xs text-slate-500">{task.customerLabel}</p>
                        </div>
                        <Badge tone={tone(task.waitingSeconds)}>{waited(task.waitingSeconds)}</Badge>
                    </div>
                    <ul className="space-y-1 text-sm">
                        {task.lines.map((line, index) => (
                            <li key={index}>
                                <span className="font-medium">{line.quantity} × {line.itemName}</span>
                                {line.variantName ? ` (${line.variantName})` : ""}
                                {line.options.length > 0 && <span className="text-slate-500">{line.options.map((o) => o.optionName).join(", ")}</span>}
                                {line.note && <span className="block text-xs italic text-slate-500">“{line.note}”</span>}
                            </li>
                        ))}
                    </ul>
                    <p className="text-xs text-slate-500">
                        {task.carriedByMe ? "You are carrying this." : carriedByOther ? `${task.pickedUpByName ?? "A colleague"} is carrying this.`
                            : task.unassigned ? "Nobody looks after this table yet." : task.mine ? "Your table." : `${task.waiterName ?? "A colleague"}'s table.`}
                    </p>
                    <div className="flex gap-2">
                        {!task.pickedUpByUserId && (
                            <Button className="flex-1" loading={isBusy} onClick={() => void run(task.orderId, () => waiter.pickup(hotel.id, task.orderId))}>I'll take it</Button>
                        )}
                        {task.carriedByMe && (
                            <Button variant="secondary" className="flex-1" loading={isBusy} onClick={() => void run(task.orderId, () => waiter.drop(hotel.id, task.orderId))}>Put back</Button>
                        )}
                        {(!carriedByOther || can("MANAGE_TABLES")) && (
                            <Button variant={task.pickedUpByUserId ? "primary" : "secondary"} className="flex-1" loading={isBusy} onClick={() => void run(task.orderId, () => waiter.deliver(hotel.id, task.orderId))}>Delivered</Button>
                        )}
                    </div>
                </Card>
            );
        })}
    </div>
    );
};