import { Alert, Badge, Card } from "@qr/ui";
import {staff} from "../api";
import { describeError } from "../errors";
import { useHotel } from "../hotel/HotelContext";
import { roleLabel } from "../hotel/roles";
import { useLoad } from "../hooks/useLoad";
import { InviteForm } from "./InviteForm";
import { MemberRow } from "./MemberRow";

const when = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export const StaffPage = () => {
    const { hotel, can } = useHotel();
    const members = useLoad(() => staff.list(hotel.id), `staff:${hotel.id}`);
    const pending = useLoad(() => staff.pending(hotel.id), `pending:${hotel.id}`);

    if (!can("MANAGE_STAFF")) return <Alert tone="info">You do not have access to staff management.</Alert>
    
    return (
        <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
            <Card>
                <h2 className="text-lg font-semibold">Staffs</h2>
                {members.loading && <p className="mt-3 text-stone-600">Loading...</p>}
                {members.error !== undefined && (
                    <Alert tone="error" className="mt-3">
                        {describeError(members.error)}
                        <button className="underline" onClick={members.reload}>Try again</button>
                    </Alert>
                )}
                <ul className="mt-2 divide-y divide-stone-200">
                    {members.data?.map((m) => (
                        <MemberRow key={m.userId} member={m} onChanged={members.reload} />
                    ))}
                </ul>
            </Card>

            <div className="space-y-4">
                <Card>
                    <h2 className="mb-4 text-lg font-semibold">Invite someone</h2>
                    <InviteForm onInvited={pending.reload} />
                </Card>
                <Card>
                    <h2 className="text-lg font-semibold">Waiting to join</h2>
                    {pending.data?.length === 0 && <p className="mt-2 text-sm text-stone-600">No open invitations.</p>}
                    <ul className="mt-2 divide-y divide-stone-200">
                        {pending.data?.map((i) => (
                            <li key={i.id} className="py-3">
                                <p className="truncate font-medium">{i.email}</p>
                                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                    {i.roles.map((r) => <Badge key={r}>{roleLabel[r]}</Badge>)}
                                    <span className="text-xs text-stone-500">expires {when(i.expiresAt)}</span>
                                </div>
                            </li>
                        ))}
                    </ul>
                    <p className="mt-3 text-xs text-stone-500">Lost the email? Invite the same address again; the new link replaces the old one.</p>
                </Card>
            </div>
        </div>
    );
}