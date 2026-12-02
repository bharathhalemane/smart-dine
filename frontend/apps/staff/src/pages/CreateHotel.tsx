import { ApiError } from "@qr/api"
import {Alert, AppShell, Card} from "@qr/ui";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { hotels } from "../api";
import { ResendVerification } from "../components/ResendVerification";
import { HotelForm } from "../hotel/HotelForm";


export const CreateHotel = () => {

    const navigate = useNavigate();
    const { user, reloadUser } = useAuth();

    return (
        <AppShell title="Set up your hotel" actions={<Link className="text-sm underline" to="/">Back</Link>}>
            <Card className="mx-auto max-w-lg">
                <p className="mb-4 text-sm text-stone-600">Tell us about your restaurant or hotel. You can change these later.</p>
                <HotelForm
                    submitLabel="Create hotel"
                    onSubmit={async (v) => {
                        const created = await hotels.create({
                            name: v.name,
                            timezone: v.timezone,
                            ...(v.address !== "" && { address: v.address }),
                        });
                        navigate(`/h/${created.id}`, { replace: true });
                    }}
                    extra={(error) => error instanceof ApiError && error.status === 403 && user ? (
                        <Alert tone="info">
                            <p className="mb-3">Please confirm your email address first.We sent you a link when you signed up.</p>
                            <ResendVerification email={user.email} />
                            <button type="button" className="mt-3 underline" onClick={() => void reloadUser()}>I have confirmed it</button>
                        </Alert>
                    ) : undefined}
                ></HotelForm>
            </Card>
        </AppShell>
    );
}