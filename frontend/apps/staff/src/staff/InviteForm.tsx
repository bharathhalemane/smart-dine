import type { HotelRole } from "@qr/api";
import { Alert, Button, TextField } from "@qr/ui";
import {useState, type FormEvent } from "react";
import { staff } from "../api";
import { describeError, fieldError } from "../errors";
import { useHotel } from "../hotel/HotelContext";
import { assignableRoles, RoleChecklist } from "./RoleChecklist";

export const InviteForm = ({ onInvited }: { onInvited: () => void }) => {
    const { hotel, isOwner } = useHotel();
    const [email, setEmail] = useState("");
    const [roles, setRoles] =  useState<HotelRole[]>([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<unknown>();
    const [sentTo, setSentTo] = useState<string>();

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setError(undefined);
        setSentTo(undefined);
        try {
            const sent = await staff.invite(hotel.id, email.trim(), roles);
            setSentTo(sent.email);
            setEmail("");
            setRoles([]);
            onInvited();
        } catch (err) {
            setError(err);
        } finally {
            setBusy(false);
        }
    }

    const emailError = fieldError(error, "email");
    const rolesError = fieldError(error, "roles");
    const general = error !== undefined && !emailError && !rolesError;

    return (
        <form onSubmit={submit} className="space-y-4 noValidate">
            {general && <Alert tone="error">{describeError(error)}</Alert>}
            {sentTo && <Alert tone="success">Invitation sent to {sentTo}. The link works for 7 days.</Alert>}
            <TextField
                label="Email address"
                type="email"
                inputMode="email"
                autoComplete="off"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={emailError}
                required
            />
            <RoleChecklist roles={assignableRoles(isOwner)} value={roles} onChange={setRoles} error={rolesError} />
            <Button type="submit" block disabled={busy || email.trim() === "" || roles.length === 0}>{busy ? "Sending..." : "Send invitation"}</Button>
        </form>
    );
}