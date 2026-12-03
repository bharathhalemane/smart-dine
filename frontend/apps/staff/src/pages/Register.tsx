import { Alert, Button, TextField } from "@qr/ui";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { auth } from "../api";
import { AuthLayout } from "../components/AuthLayout";
import { describeError, fieldError } from "../errors";
import { ResendVerification } from "../components/ResendVerification";

const MIN_PASSWORD = 10;

export const Register = () => {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<unknown>(null);
    const [doneFor, setDoneFor] = useState<string | null>(null);
    
    const submit = async (e: FormEvent) => {
        e.preventDefault();
        if (password.length < MIN_PASSWORD) {
            setError(new Error("short"));
            return;
        }
        setBusy(true);
        setError(null);
        try {
            await auth.register({ name: name.trim(), email: email.trim(), password });
            setDoneFor(email.trim());
        } catch (err) {
            setError(err);
        } finally {
            setBusy(false);
        }
    }

    if (doneFor) {
        return (
            <AuthLayout title="Check your email" subtitle={`We sent a link to ${doneFor}. Open it to confirm your address.`}>
                <ResendVerification email={doneFor} />
                <p className="mt-6 text-sm">
                    <Link to="/login" className="inline-block py-2 text-brand-700 underline">Back to sign in</Link>
                </p>
            </AuthLayout>
        );
    }

    const shortPassword = error instanceof Error && error.message === "short";

    return (
        <AuthLayout title="Create your account" subtitle="you can add your hotel after signing in.">
            <form onSubmit={submit} className="space-y-4" noValidate>
                {error != null && !shortPassword && <Alert tone="error">{describeError(error)}</Alert>}
                <TextField label="Your name" autoComplete="name" required value={name} maxLength={100}
                onChange={(e) => setName(e.target.value)} error={fieldError(error, "name")}
                />
                <TextField label="Email" type="email" autoComplete="email" inputMode="email" required value={email}
                onChange={(e) => setEmail(e.target.value)} error={fieldError(error, "email")}
                />
                <TextField
                    label="Password"
                    type="password"
                    revealable
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    hint={`Enter at least ${MIN_PASSWORD} characters.`}
                    error={shortPassword ? `Use at least ${MIN_PASSWORD} characters.`: fieldError(error, "password")}
                />
                <Button type="submit" block className="w-full" disabled={busy || !name || !email || !password}>
                    {busy ? "Creating..." : "Create account"}
                </Button>
            </form>
            <p className="mt-6 text-sm">
                Already have an account? <Link to="/login" className="inline-block py-2 text-brand-700 underline">Sign in</Link>
            </p>
        </AuthLayout>
    );
}