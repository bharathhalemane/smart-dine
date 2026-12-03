import { Alert, Card } from "@qr/ui";
import { useState } from "react";
import { staff } from "../api";
import { describeError } from "../errors";
import { useLoad } from "../hooks/useLoad";
import { useHotel } from "./HotelContext";


export const StaffPermissions = () => {
    const { hotel } = useHotel();
    const loaded = useLoad(() => staff.permissionSettings(hotel.id), `perm:${hotel.id}`);
    const [override, setOverride] = useState<{ waitersMayClearTables: boolean; cashiersMayAdjustBills: boolean }>();
    const [error, setError] = useState<unknown>();
    const [busy, setBusy] = useState(false);
    const current = override ?? loaded.data;

    const toggle = async (change: { waitersMayClearTables?: boolean; cashiersMayAdjustBills?: boolean }) => {
        setBusy(true);
        setError(undefined);
        try{
            setOverride(await staff.updatePermissionSettings(hotel.id, change));
        } catch(err) {
            setError(err);
        } finally {
            setBusy(false);
        }
    }

    return (
        <Card className="max-w-lg">
            <h2 className="mb-1 text-lg font-semibold">What staff may do</h2>
            <p className="mb-4 text-sm text-stone-600">Managers always can. These switches decide for waiters and cashiers.</p>
            {loaded.error !== undefined && <Alert tone="error">{describeError(loaded.error)}</Alert>}
            {error !== undefined && <Alert tone="error" className="mb-3">{describeError(error)}</Alert>}
            {current && (
                <div className="space-y-2">
                    <Switch label="Waiters may clear tables" checked={current.waitersMayClearTables} disabled={busy} onChange={(v) => void toggle({ waitersMayClearTables: v })} />
                    <Switch label="Cashiers may adjust bills" checked={current.cashiersMayAdjustBills} disabled={busy}
                        onChange={(v) => void toggle({ cashiersMayAdjustBills: v })} />
                </div>
            )}
        </Card>
    );
}


const Switch = ({ label, checked, disabled, onChange }: { label: string; checked: boolean; disabled: boolean; onChange: (v: boolean) => void }) => {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-lg border border-stone-300 px-3 py-2">
      <span>{label}</span>
      <input type="checkbox" role="switch" className="size-5 accent-brand-600" checked={checked} disabled={disabled}
        onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}