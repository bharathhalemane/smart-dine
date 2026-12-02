import { Alert, Button } from "@qr/ui";
import { useState } from "react";
import { auth } from "../api";
import { describeError } from "../errors";

export const ResendVerification = ({ email }: { email: string }) => {
    const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
    const [error, setError] = useState<unknown>(null);
    const resend = async () => {
        setState("sending");
        setError(null);
        try {
            await auth.resendVerification(email);
            setState("sent");
        } catch (err) {
            setError(err);
            setState("idle");
        }
    }

    return (
        <div className="space-y-3">
            {error != null && <Alert tone="error">{describeError(error)}</Alert>}
            {state === "sent" && <Alert tone="success">A new link is on its way. Check your inbox and spam folder.</Alert>}
            <Button variant="secondary" block className="w-full" onClick={resend} disabled={state === "sending"}>
                {state === "sending" ? "Sending..." : "Send the link again"}
            </Button>
        </div>
    );
}
