import { Alert, Button, TextField } from "@qr/ui";
import {useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from  "react-router-dom";
import { auth } from "../api";
import { AuthLayout } from "../components/AuthLayout";
import { describeError, fieldError } from "../errors";

const MIN_PASSWORD = 10;

export const ResetPassword = () => {
    const [params] = useSearchParams();
    const token = params.get("token") ?? "";
    const navigate = useNavigate();
    const [password, setPassword] = useState("");
    const [ again, setAgain] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<unknown>(null);
    const [problem, setProblem] = useState<string | undefined>();

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setProblem(undefined);
        if (password.length < MIN_PASSWORD) return setProblem(`Use at least ${MIN_PASSWORD} characters.`);
        if (password !== again) return setProblem("The two passwords do not match.")
        setBusy(true);
        setError(null);
        try {
            await auth.resetPassword(token, password);
            navigate("/login", { replace: true, state: { notice: "your password was changed. sign in with the new one." } });
        } catch (err) {
            setError(err);
            setBusy(false);
        }
    }

    if (!token) {
        return (
            <AuthLayout title="Choose a new password">
                <Alert tone="error">This link is incomplete. Ask for a new one.</Alert>
                <p className="mt-6 text-sm">
                    <Link to="/forgot-password" className="inline-block py-2 text-brand-700 underline">Send me a new link</Link>
                </p>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout title="Choose a new password">
            <form onSubmit={submit} className="space-y-4" noValidate>
                {error != null && (
                    <Alert tone="error">{describeError(error)}{" "}
                    <Link to="/forgot-password" className="underline">Send me a new Link</Link>
                    </Alert>
                )}
                <TextField 
                    label="New Password"
                    type="password"
                    revealable
                    autoComplete="new-password" required 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    hint={`At least  ${MIN_PASSWORD} characters.`}
                    error={problem?.startsWith("Use") ? problem : fieldError(error, "newPassword")}
                />
                <TextField 
                    label="Type it again"
                    type="password"
                    autoComplete="new-password" 
                    required value={again}
                    onChange={(e) => setAgain(e.target.value)} 
                    error={problem?.startsWith("The two") ? problem : undefined}
                />
                
                <Button type="submit" block className="w-full" disabled={busy || !password || !again}>{busy ? "Saving..." : "Save new password"}</Button>
            </form>
        </AuthLayout>
    )
}