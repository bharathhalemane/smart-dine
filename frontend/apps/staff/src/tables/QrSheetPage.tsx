import { Alert, Button, Card } from "@qr/ui";
import {useRef, useState} from "react";
import { Link } from "react-router-dom";
import { tables } from "../api";
import { describeError } from "../errors";
import { useHotel } from "../hotel/HotelContext";
import { useLoad } from "../hooks/useLoad";

const MAX_PER_SHEET = 100;

export const QrSheetPage = () => {
    const { hotel, can } = useHotel();
    const loaded = useLoad(() => tables.list(hotel.id), `sheet:${hotel.id}`);
    const [picked, setPicked] = useState<Set<string>>();
    const [confirming, setConfirming] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<unknown>();
    const [html, setHtml] = useState<string>();
    const frame = useRef<HTMLIFrameElement>(null);

    if (!can("MANAGE_TABLES")) return <Alert tone="info">You do not have access to table management.</Alert>;

    const active = loaded.data?.filter((t) => t.active) ?? [];
    const chosen = picked ?? new Set(active.map((t) => t.id));

    const toggle = (id: string) => {
        const next = new Set(chosen);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setPicked(next);
        setConfirming(false);
    };

    const create = async () => {
        setBusy(true);
        setError(undefined);
        try {
            setHtml(await tables.qrSheet(hotel.id, [...chosen]));
            setConfirming(false);
        } catch (err) {
            setError(err);
        }finally{
            setBusy(false);
        }
    }
    
    const downloadHref = html ? URL.createObjectURL(new Blob([html], { type: "text/html" })) : undefined;

    return (
        <div className="max-w-3xl space-y-4">
            <Link to=".." relative="path" className="inline-block py-2 text-sm">Back to tables</Link>
            <Card>
                <h2 className="text-lg font-semibold">Print QR codes</h2>
                {loaded.loading && <p className="mt-3 text-stone-600">Loading...</p>}
                {loaded.error !== undefined && <Alert tone="error" className="mt-3">
                    {describeError(loaded.error)}</Alert>}
                {loaded.data && active.length === 0 && <p className="mt-3 text-sm text-stone-600">There are no active tables.</p>}
                {active.length > 0 && (
                    <>
                        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                            <button className="min-h-11 underline" onClick={() => {
                                setPicked(new Set(active.map((t) => t.id)));
                                setConfirming(false);
                            }}>Select all</button>
                            <button className="min-h-11 underline" onClick={() => {
                                setPicked(new Set());
                                setConfirming(false);
                            }}>Select none</button>
                            <span className="text-stone-600">{chosen.size} of {active.length} selected</span>
                        </div>
                        <ul className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                            {active.map((t) => (
                                <li key={t.id}>
                                    <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-stone-300 bg-white px-3 py-2 has-checked:border-brand-600 has-checked:bg-brand-50">
                                        <input
                                            type="checkbox"
                                            className="size-5 accent-brand-600"
                                            checked={chosen.has(t.id)}
                                            onChange={() => toggle(t.id)}
                                        />
                                        <span>Table {t.number}{t.section ? <span className="text-xs text-stone-500"> · {t.section}</span> : null}</span>
                                    </label>
                                </li>
                            ))}
                        </ul>

                        {chosen.size > MAX_PER_SHEET && <Alert tone="error" className="mt-3">Select at most {MAX_PER_SHEET} tables per sheet.</Alert>}
                        {error !== undefined && <Alert tone="error" className="mt-3">{describeError(error)}</Alert>}
                        
                        {!confirming ? (
                            <div className="mt-4">
                                <Button disabled={chosen.size === 0 || chosen.size > MAX_PER_SHEET} onClick={() => setConfirming(true)}>Create sheet</Button>
                            </div>
                        ) : (
                            <div className="mt-4 space-y-3">
                                <Alert tone="info">
                                    Creating the sheet makes a new QR code for each of the {chosen.size} selected tables. Their old codes stop working at once, so replace any that are already on the tables.
                                </Alert>
                                <div className="flex gap-2">
                                    <Button disabled={busy} onClick={() => void create()}>{busy ? "Creating..." : "Yes, create the sheet"}</Button>
                                    <Button variant="secondary" onClick={() => setConfirming(false)}>Cancel</Button>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </Card>

            {html && (
                <Card>
                    <h2 className="mb-3 text-lg font-semibold">Your sheet</h2>
                    <div className="mb-3 flex flex-wrap gap-2">
                        <Button onClick={() => frame.current?.contentWindow?.print()}>Print</Button>
                        {downloadHref && (
                            <a href={downloadHref} className="inline-flex min-h-11 items-center rounded-lg border border-stone-300 px-4 py-2 font-medium hoverLbg-stone-50" download="qr-codes.html">Save as file</a>
                        )}
                    </div>
                    <iframe ref={frame} title="QR code sheet" srcDoc={html} sandbox="allow-same-origin allow-modals" className="h-28rem w-full rounded-lg border border-stone-200 bg-white" />
                </Card>
            )}
        </div>
    );
}