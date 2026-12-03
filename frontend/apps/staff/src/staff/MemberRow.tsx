import type { HotelRole, StaffMember } from "@qr/api";
import { Alert, Badge, Button } from "@qr/ui";
import {useState} from "react";
import {useNavigate} from "react-router-dom";
import { staff } from "../api";
import { useAuth } from "../auth/AuthContext";
import { describeError } from "../errors";
import { useHotel } from "../hotel/HotelContext";
import { roleLabel } from "../hotel/roles";
import { assignableRoles, RoleChecklist } from "./RoleChecklist";

export const MemberRow = ({ member, onChanged }: { member: StaffMember; onChanged: () => void }) => {
    const { hotel, isOwner } = useHotel();
    const { user } = useAuth();
    const navigate = useNavigate();
    const isMe = user?.id === member.userId;
    const privileged = member.roles.includes("OWNER") || member.roles.includes("MANAGER");
    const mayManage = !privileged || isOwner;

    const [mode, setMode] = useState<"view" | "edit" | "confirm">("view");
    const [roles, setRoles] = useState<HotelRole[]>(member.roles);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<unknown>();

    const run = async (action: () => Promise<unknown>) => {
        setBusy(true);
        setError(undefined);
        try {
            await action();
            setMode("view");
            onChanged();
        } catch (err) {
            setError(err);
        } finally {
            setBusy(false);
        }
    }

    const editable = assignableRoles(isOwner);
    const fixed = member.roles.filter((r) => !editable.includes(r));

    return (
        <li className="py-4">
            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                <div className="min-w-0">
                    <p className="truncate font-medium">{member.name}{isMe && <span className="ml-2 text-sm font-normal text-stone-500">(you)</span>}</p>
                    <p className="truncate text-sm text-stone-600">{member.email}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                        {member.roles.map((r) => <Badge key={r} tone={r === "OWNER" ? "success" : "neutral"}>{roleLabel[r]}</Badge>)}
                    </div>
                </div>
                {mode === "view" && mayManage && (
                    <div className="flex gap-2">
                        {!isMe && <Button variant="secondary" onClick={() => { setRoles(member.roles); setMode("edit"); }}>Change roles</Button>}
                        <Button variant="secondary" onClick={() => setMode("confirm")}>{isMe ? "Leave" : "Remove"}</Button>
                    </div>
                )}
            </div>

            {error !== undefined && <Alert tone="error" className="mt-3">{describeError(error)}</Alert>}

            {mode === "edit" && (
                <div className="mt-3 space-y-3">
                    <RoleChecklist
                        roles={editable}
                        value={roles.filter((r) => editable.includes(r))}
                        legend={`Roles for ${member.name}`}
                        onChange={(next) => setRoles([...fixed, ...next])}
                    />
                    <div className="flex gap-2">
                        <Button disabled={busy || roles.length === 0} onClick={() => void run(() => staff.changeRoles(hotel.id, member.userId, roles))}>
                            {busy ? "Saving..." : "Save roles"}
                        </Button>
                        <Button variant="secondary" onClick={() => setMode("view")}>Cancel</Button>
                    </div>
                </div>
            )}

            {mode === "confirm" && (
                <div className="mt-3 space-y-3">
                    <Alert tone="info">
                        {isMe ? "You will lose access to this hotel." : `${member.name} will lose access to this hotel.`}
                    </Alert>
                    <div className="flex gap-2">
                        <Button variant="danger" disabled={busy} onClick={() => void run(async () => {
                            await staff.remove(hotel.id, member.userId);
                            if (isMe) navigate("/", { replace: true });
                        })}>{busy ? "Working..." : isMe ? "Yes, leave" : "Yes, remove"}</Button>
                        <Button variant="secondary" onClick={() => setMode("view")}>Cancel</Button>
                    </div>
                </div>
            )}
        </li>
    );
}