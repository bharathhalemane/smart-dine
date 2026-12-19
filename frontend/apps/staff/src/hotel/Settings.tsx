import { Alert, Card } from "@qr/ui";
import { hotels } from "../api";
import { HotelForm } from "./HotelForm";
import { StaffPermissions } from "./StaffPermissions";
import { useHotel } from "./HotelContext";
import { RouteOnboardingCard } from "../payout/RouteOnboardingCard";

export const Settings = () => {
    const { hotel, isOwner, setHotel } = useHotel();
    if (!isOwner) return <Alert tone="info">Only the owner can change the hotel's details.</Alert>;

    return (
        <div className="space-y-4">
            <Card className="max-w-lg">
                <h2 className="mb-4 text-lg font-semibold">Hotel details</h2>
                <HotelForm
                    initial={hotel}
                    submitLabel="Save changes"
                    onSubmit={async (v) => setHotel(await hotels.update(hotel.id, { name: v.name, address: v.address, timezone: v.timezone }))}
                />
            </Card>
            <StaffPermissions /> 
            <RouteOnboardingCard key={hotel.id} hotelId={hotel.id} />
        </div>
    );
}