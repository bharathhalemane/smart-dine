import { Alert, Button, TextField } from "@qr/ui";
import {useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { auth } from "../api";
import { AuthLayout } from "../components/AuthLayout";
import { describeError, fieldError } from "../errors";

export const ForgotPassword = () => {
    const [email, setEmail] = useState("");
    const [busy, setBusy] = useState(false);
    const [sent, setSent] = useState(false);
    const [error, setError] = useState<unknown>(null);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
            await auth.forgotPassword(email.trim());
            setSent(true);
        }catch(err){
            setError(err);
        } finally {
            setBusy(false);
        }
    }

    if (sent) {
        return (
            <AuthLayout title="Check your email">
                <Alert tone="success">If an account exists for {email.trim()}, we have sent a link to choose a new password. It expires soon, so use it now.</Alert>
                <p className="mt-6 text-sm">
                    <Link to="/login" className="inline-block py-2 text-brand-700 underline">Back to sign in</Link>
                </p>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout title="Forgot your password?" subtitle="Enter your email and we will send you a link.">
            <form onSubmit={submit} className="space-y-4" noValidate>
                {error != null && <Alert tone="error">{describeError(error)}</Alert>}
                <TextField
                    label="Email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    required value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    error={fieldError(error, "email")}
                />
                <Button type="submit" block className="w-full" disabled={busy || !email}>{busy ? "Sending..." : "Send the link"}</Button>
            </form>
            <p className="mt-6 text-sm">
                <Link to="/login" className="inline-block py-2 text-brand-700 underline">Back to sign in</Link>
            </p>
        </AuthLayout>
    );
}