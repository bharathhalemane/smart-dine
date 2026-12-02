import { Alert, Button, TextField } from "@qr/ui";
import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { safeReturnPath } from "../auth/guards";
import { AuthLayout } from "../components/AuthLayout";
import { describeError, fieldError } from "../errors";

export const Login = () => {
    const { signIn } = useAuth();
    const navigate = useNavigate();
    const location = useLocation() as { state?: { from?: string; notice?: string } };
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<unknown>(null);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
            await signIn(email.trim(), password);
            navigate(safeReturnPath(location.state?.from), { replace: true });
        }catch(err){
            setError(err);
            setBusy(false);
        }
    }

    return (
        <AuthLayout title="Sign in" subtitle="For hotel owners and staff.">
            {location.state?.notice && <Alert tone="success" className="mb-4">{location.state.notice}</Alert>}
            <form onSubmit={submit} className="space-y-4" noValidate>
                {error != null && <Alert tone="error">{describeError(error)}</Alert>}
                <TextField
                    label="Email"
                    type="email"
                    autoComplete="username"
                    inputMode="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    error={fieldError(error, "email")}
                />
                <TextField
                    label="Password"
                    type="password"
                    revealable
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    error={fieldError(error, "password")}
                />
                <Button type="submit" block className="w-full" disabled={busy || !email || !password}>{busy ? "Signing in..." : "Sign in"}</Button>
            </form>
            <div className="mt-6 flex flex-col gap-2 text-sm sm:flex-row sm:justify-between">
                <Link to="/forgot-password" className="inline-block py-2 text-brand-700 underline">Forget your password</Link>
                <Link to="/register" className="inline-block py-2 text-brand-700 underline">Create an account</Link>
            </div>
        </AuthLayout>
    );
}