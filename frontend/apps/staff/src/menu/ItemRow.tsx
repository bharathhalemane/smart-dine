import type { MenuItem } from "@qr/api";
import { Badge, Button, DietMark, formatMoney, Switch } from "@qr/ui";
import { Pencil } from "lucide-react";
import { Link } from "react-router-dom";

interface Props {
    item: MenuItem;
    canEdit: boolean;
    onToggle?: (available: boolean) => void;
    onRestore?: () => void;
    busy?: boolean;
}


export const ItemRow = ({ item, canEdit, onToggle, onRestore, busy} : Props) => {
    return (
        <li className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
                <p className="flex items-center gap-2 font-medium">
                    <DietMark diet={item.diet} />
                    <span className="truncate">{item.name}</span>
                </p>
                <p className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-stone-600">
                    {formatMoney(item.priceMinor, item.currency)}
                    {!item.active && <Badge tone="warning">Hidden</Badge>}
                    {item.active && !item.available && <Badge tone="danger">Sold out</Badge>}
                </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
                {item.active && onToggle && (
                    <Switch
                        label={`${item.name} available`}
                        checked={item.available}
                        disabled={busy} 
                        onChange={onToggle}
                    />
                )}
                {item.active && canEdit && (
                    <Link to={`items/${item.id}`} aria-label={`Edit ${item.name}`} className="inline-flex size-11 items-center justify-center rounded-lg text-stone-600 hover:bg-stone-100">
                        <Pencil className="size-5" aria-hidden/>
                    </Link>
                )}
                {!item.active && onRestore && <Button variant="secondary" disabled={busy} onClick={ onRestore}>Restore</Button>}
            </div>
        </li>
    )
}