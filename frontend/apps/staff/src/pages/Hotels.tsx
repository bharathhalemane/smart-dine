import { Alert, AppShell, Badge, Button, buttonStyles, Card } from "@qr/ui";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { hotels } from "../api";
import { describeError } from "../errors";
import { roleLabel } from "../hotel/roles";
import { useLoad } from "../hooks/useLoad";
import { ResendVerification } from "../components/ResendVerification";

export const Hotels = () => {
    const { user, signOut } = useAuth();
    const list = useLoad(() => hotels.mine(), "mine"); 

    if (list.data?.length === 1) return <Navigate to={`/h/${list.data[0]!.hotel.id}`} replace />
    if (list.data?.length === 0) return <Navigate to="/hotels/new" replace />;

    return (
        <AppShell title="Your hotels" actions={<Button variant="secondary" onClick={() => void signOut()}>Sign out</Button>}>
            <div className="space-y-4">
                {user && !user.emailVerified && (
                    <Alert tone="info">Please confirm your email address. We sent you a link when you signed up.</Alert>
                )}
                {list.loading && <p className="text-stone-600">Loading...</p>}
                {list.error !== undefined && (
                    <Alert tone="error">
                        {describeError(list.error)} <button className="underline" onClick={list.reload}>Try again</button>
                    </Alert>
                )}
                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {list.data?.map(({ hotel, roles }) => (
                        <li key={hotel.id}>
                            <Link to={`/h/${hotel.id}`} className="block rounded0xl focus-visible:outline-2 focus-visible:outline-offset-2">
                                <Card className="h-full transition-shadow hover:shadow-md">
                                    <div className="flex items-start justify-between gap-2">
                                        <h2 className="text-lg font-semibold">{hotel.name}</h2>
                                        {hotel.status !== "ACTIVE" && <Badge tone="warning">
                                            {hotel.status === "SUSPENDED" ? "Suspended" : "Closed"}
                                        </Badge>}
                                    </div>
                                    {hotel.address && <p className="mt-1 text-sm text-stone-600">{hotel.address}</p>}
                                    <p className="mt-3 text-sm text-stone-500">{ roles.map((r) => roleLabel[r]).join(", ")}</p>
                                </Card>
                            </Link>
                        </li>
                    ))}
                </ul>
                {list.data && (
                    <Link to="/hotels/new" className={buttonStyles({variant: "secondary", block:true})}>Add another hotel</Link>
                )}
                {user && !user.emailVerified && <div className="sm:max-w-xs"><ResendVerification email={user.email} /></div>}
            </div>
        </AppShell>
    )
}