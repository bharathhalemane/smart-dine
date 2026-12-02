import { Alert, Button } from "@qr/ui";
import {useEffect, useRef, useState} from "react";
import {Link, useSearchParams} from "react-router-dom";
import {auth} from "../api";
import {useAuth} from "../auth/AuthContext";
import {AuthLayout} from "../components/AuthLayout";
import {describeError} from "../errors";

type State = { kind: "working" } | { kind: "done" } | { kind: "failed"; message: string };

export const VerifyEmail = () => {
    const [params] = useSearchParams();
    const token = params.get("token") ?? "";
    const { status, reloadUser} = useAuth();
    const [state, setState] = useState<State>(token ? { kind: "working" } : { kind: "failed", message: "This link is incomplete" });

    const used = useRef(false);

    useEffect(() => {
        if (!token || used.current) return;
        used.current = true;
        auth.verifyEmail(token)
            .then(async () => {
                setState({ kind: "done" });
                if (status === "signedIn") await reloadUser().catch(() => undefined);
            })
            .catch((err) => setState({ kind: "failed", message: describeError(err) }));
    }, [token]);
    
    return (
        <AuthLayout title="Confirm your email">
            {state.kind === "working" && <Alert>Checking your link...</Alert>}
            {state.kind === "done" && (
                <div className="space-y-4">
                    <Alert tone="success">Your email is confirmed. Thank you!</Alert>
                    <Link to={status === "signedIn" ? "/" : "/login"}>
                        <Button block className="w-full">
                            {status === "signedIn" ? "Continue" : "Sign in"}
                        </Button>
                    </Link>
                </div>
            )}
            {state.kind === "failed" && (
                <div className="space-y-4">
                    <Alert tone="error">{state.message}</Alert>
                    <p className="text-sm text-stone-600">
                        Links expire after a while and work only once. Sign in and we can send you a new one.
                    </p>
                    <Link to="/login">
                        <Button variant="secondary" block className="w-full">Go to sign in</Button>
                    </Link>
                </div>
            )}
        </AuthLayout>    
    )
}