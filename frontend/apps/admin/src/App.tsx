import { createApiClient } from "@qr/api";
import { AppShell, Button, Card } from "@qr/ui";
import { useEffect, useState } from "react";

const api = createApiClient({ staffAuth: true });

export function App() {
    const [backend, setBackend] = useState<"checking" | "up" | "down">("checking");

    useEffect(() => {
        let alive = true;
        void api.reachable().then((ok) => alive && setBackend(ok ? "up" : "down"))
            .catch(() => alive && setBackend("down"));
        return () => {
            alive = false;
        };
    }, []);

    return (
        <AppShell title="Platform admin">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Card>
                    <h2 className="text-base font-semibold">
                        Setup check
                    </h2>
                    <p className="mt-2 text-sm text-stone-600">
                        Backend:{" "}
                        <strong className={backend === "up" ? "text-green-700" : backend === "down" ? "text-red-700" : ""}>
                            {backend === "checking" ? "checking..." : backend === "up" ? "reachable" : "not reachable"}
                        </strong>
                    </p>
                    <div className="mt-4">
                        <Button block onClick={() => location.reload()}>
                            Check again
                        </Button>
                    </div>
                </Card>
            </div>
        </AppShell>
    );
}