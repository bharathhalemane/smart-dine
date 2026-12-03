import { ApiError } from "@qr/api";
import { Alert, Button, TextField } from "@qr/ui";
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { staff } from "../api";
import { useAuth } from "../auth/AuthContext";
import { AuthLayout } from "../components/AuthLayout";
import { FullScreenMessage } from "../components/FullScreenMessage";
import { ResendVerification } from "../components/ResendVerification";
import { describeError, fieldError } from "../errors";
import { roleLabel } from "../hotel/roles";
import { useLoad } from "../hooks/useLoad";



export const AcceptInvitation = () => {
    const [params] = useSearchParams();
    const token = params.get("token") ?? "";
    const { status, user } = useAuth();
    const navigate = useNavigate();
    const preview = useLoad(() => staff.preview(token), `invite:${token}`);
    const [name, setName] = useState("");
    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<unknown>();

    if (token === "") {
        return (
            <AuthLayout title="Invitation">
                <Alert tone="error">
                    This invitation link is incomplete. Open the link from your email again.
                </Alert>
            </AuthLayout>
        );
    }
    if (preview.loading || status === "loading") return <FullScreenMessage>Loading...</FullScreenMessage>;
    if (preview.error !== undefined || !preview.data) {
        const dead = preview.error instanceof ApiError && preview.error.status === 404;
        return (
            <AuthLayout title="Invitation">
                <Alert tone="error">
                    {dead ? "This invitation is no longer valid. It may have expired or already been used. Ask for a new one." : describeError(preview.error)}
                </Alert>
                <Link to="/" className="mt-4 inline-block py-2 text-brand-700 underline">Go to the home page</Link>
            </AuthLayout>
        );
    }

    const invite = preview.data;
    const roles = invite.roles.map((r) => roleLabel[r]).join(", ");
    const heading = `Join ${invite.hotelName}`;
    const subtitle = `You were invited as ${roles}.`;
    const here = `/accept-invitation?token=${encodeURIComponent(token)}`;

    const acceptExisting = async () => {
        setBusy(true);
        setError(undefined);
        try {
            const joined = await staff.accept(token);
            navigate(`/h/${joined.hotelId}`, { replace: true });
        } catch (err) {
            setError(err);
            setBusy(false);
        }
    }

    const createAccount = async (e: FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setError(undefined);
        try{
            await staff.acceptNew(token, name.trim(), password);
            navigate("/login", { replace: true, state: { from: "/", notice: `Your account is ready and you have joined ${invite.hotelName}. Sign in with ${invite.email}.` } });
        } catch (err) {
            setError(err);
            setBusy(false);
        }
    }

    // Signed in
    if (status === "signedIn" && user) {
        if (user.email.toLowerCase() !== invite.email.toLowerCase()) {
            return (
                <AuthLayout title={heading} subtitle={subtitle}>
                    <Alert tone="error">
                        This invitation was sent to {invite.email}, but you are signed in as {user.email}. Sign out and open the link again with the right account.
                    </Alert>
                    <Link to="/" className="mt-4 inline-block py-2 text-brand-700 underline">Back to your hotels</Link>
                </AuthLayout>
            );
        }
        
        return (
            <AuthLayout title={heading} subtitle={subtitle}>
                <div className="space-y-4">
                    {error !== undefined && <Alert tone="error">{describeError(error)}</Alert>}
                    {!user.emailVerified && (
                        <Alert tone="info">
                            <p className="mb-3">Please confirm your email address before joining.</p>
                            <ResendVerification email={user.email} />
                        </Alert>
                    )}
                    <Button block className="w-full" disabled={busy || !user.emailVerified} onClick={() => void acceptExisting()}>{busy ? "Joining..." : "Accept invitation"}</Button>
                </div>
            </AuthLayout>
        );
    }

    // Signed out, already has an account: sign in first, then come back here.
    if (invite.accountExists) {
        return (
            <AuthLayout title={heading} subtitle={subtitle}>
                <p className="mb-4 text-sm text-stone-700">You already have an account for {invite.email}. Sign in to accept.</p>
                <Link to="/login" state={{ from: here }} className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-brand-600 px-4 py-2 font-medium text-white hover:bg-brand-700">
                    Sign in
                </Link>
            </AuthLayout>
        );
    }

    // Signed out, new person.
    return (
        <AuthLayout title={heading} subtitle={subtitle}>
            <form onSubmit={createAccount} className="space-y-4" noValidate>
                {error !== undefined && !fieldError(error, "name") && !fieldError(error, "password") && <Alert tone="error">{describeError(error)}</Alert>}
                <TextField label="Email" value={invite.email} readOnly disabled />
                <TextField label="Your name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} error={fieldError(error, "name")} required />
                <TextField label="Choose a password" type="password" revealable autoComplete="new-password" value={password}
                    onChange={(e) => setPassword(e.target.value)} hint="At least 10 characters." error={fieldError(error, "password")} required />
                <Button type="submit" block className="w-full" disabled={busy || name.trim() === "" || password.length < 10}>
                    {busy ? "Creating..." : "Create account and join"}
                </Button>
            </form>
        </AuthLayout>
    );

}