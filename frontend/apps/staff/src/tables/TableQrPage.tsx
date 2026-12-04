import { ApiError, type IssuedQr } from "@qr/api";
import { Alert, Button, buttonStyles, Card } from "@qr/ui";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { tables } from "../api";
import { describeError } from "../errors";
import { useHotel } from "../hotel/HotelContext";
import { useLoad } from "../hooks/useLoad";

const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "");

export const TableQrPage = () => {
    const { tableId = "" } = useParams();
    const { hotel, can } = useHotel();
    const loaded = useLoad(async () => {
        const [table, status] = await Promise.all([tables.get(hotel.id, tableId), tables.qrStatus(hotel.id, tableId)]);
        return { table, status };
    }, `qr:${tableId}`);
    const [issued, setIssued] = useState<IssuedQr>();
    const [revoked, setRevoked] = useState(false);
    const [confirm, setConfirm] = useState<"replace" | "turnoff">();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<unknown>();
    const [copied, setCopied] = useState(false);

    if (!can("MANAGE_TABLES")) return <Alert tone="info">You do not have access to table management.</Alert>;

    if (loaded.loading) return <p className="text-stone-600">Loading...</p>;

    if (loaded.error !== undefined || !loaded.data) {
        const missing = loaded.error instanceof ApiError && loaded.error.status === 404;
        return <Alert tone="error">{missing ? "We could not find that table." : describeError(loaded.error)}</Alert>;
    }

    const { table, status } = loaded.data;
    const hasCode = !revoked && (issued !== undefined || status.active);

    const act = async (action: () => Promise<void>) => {
        setBusy(true);
        setError(undefined);
        try {
            await action();
            setConfirm(undefined);
        } catch (err) {
            setError(err);
        } finally {
            setBusy(false);
        }
    }

    const copyLink = async (link: string) => {
        try {
            await navigator.clipboard.writeText(link);
            setCopied(true);
        } catch{
            
        }
    }

    return (
        <div className="max-w-lg space-y-4">
            <Link to=".." relative="path" className="inline-block py-2 text-sm">Back to tables</Link>
            <Card>
                <h2 className="text-lg font-semibold">Table {table.number} QR code</h2>
                <p className="text-sm text-stone-600">{table.capacity} seats {table.section ? `, ${table.section}` : ""}</p>

                {error !== undefined && <Alert tone="error" className="mt-4">{describeError(error)}</Alert>}
                
                {issued ? (
                    <div className="mt-4 space-y-3">
                        <Alert tone="success">New QR code ready. The old one no longer works.</Alert>
                        <img
                            src={issued.qrImage}
                            alt={`QR code for table ${table.number}`}
                            className="mx-auto w-full max-w-xs rounded-lg ring-1 ring-stone-200"
                        />
                        <p className="break-all text-center text-sm text-stone-600">{issued.scanUrl}</p>
                        <p className="text-sm text-stone-600">This is the only time the code is shown. Download it now, or print a sheet of codes.</p>
                        <div className="flex flex-wrap gap-2">
                            <a href={issued.qrImage} download={`table-${table.number}-qr.png`} className={buttonStyles({ block: true })}>Download image</a>
                            <Button variant="secondary" onClick={() => void copyLink(issued.scanUrl)}>{copied ? "Link copied" : "Copy link"}</Button>
                        </div>
                    </div>
                ) : (
                    <p className="mt-4 text-sm text-stone-700" role="status">
                        {revoked || !status.active ? "This table has no working QR code." : `A QR code has been active since ${when(status.issuedAt)}.`}
                    </p>
                )}

                {confirm === undefined && (
                    <div className="mt-4 flex flex-wrap gap-2">
                        <Button
                            variant={hasCode ? "secondary" : "primary"}
                            disabled={busy}
                            onClick={() => (hasCode ? setConfirm("replace") : void act(async () => {
                                setIssued(await tables.issueQr(hotel.id, table.id));
                                setRevoked(false);
                                setCopied(false);
                            }))}
                        >
                            {hasCode ? "Create a new QR code" : "Create QR code"}
                        </Button>
                        {hasCode && <Button variant="secondary" onClick={() => setConfirm("turnoff")}>Turn off QR code</Button>}
                    </div>
                )}

                {confirm === "replace" && (
                    <div className="mt-4 space-y-3">
                        <Alert tone="info">The current QR code stops working at once. Any copy already printed or stuck on the table must be replaced.</Alert>
                        <div className="flex gap-2">
                            <Button disabled={busy} onClick={() => void act(async () => {
                                setIssued(await tables.issueQr(hotel.id, table.id));
                                setRevoked(false);
                                setCopied(false);
                            })}>{busy ? "Working..." : "Yes, create a new one"}</Button>
                            <Button variant="secondary" onClick={ () => setConfirm(undefined)}>Cancel</Button>
                        </div>
                    </div>
                )}

                {confirm === "turnoff" && (
                    <div className="mt-4 space-y-3">
                        <Alert tone="info">Customers scanning this table's QR code will not be able to order until you create a new one.</Alert>
                        <div className="flex gap-2">
                            <Button variant="danger" disabled={busy} onClick={() => void act(async () => {
                                await tables.revokeQr(hotel.id, table.id);
                                setIssued(undefined);
                                setRevoked(true);
                            })}>{busy ? "Working..." : "Yes, turn off"}</Button>
                            <Button variant="secondary" onClick={() => setConfirm(undefined)}>Cancel</Button>
                        </div>
                    </div>
                )}
            </Card>
        </div>
    );
}