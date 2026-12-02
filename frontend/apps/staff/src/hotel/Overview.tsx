import { Badge, Card } from "@qr/ui";
import { useHotel } from "./HotelContext";
import { roleLabel } from "./roles";

export const Overview = () => {
    const { hotel, roles } = useHotel();
    return (
        <div className="grid gap-4 sm:grid-cols-2">
            <Card>
                <h2 className="text-lg font-semibold">
                    {hotel.name}
                </h2>
                {hotel.address && <p className="mt-1 text-sm text-stone-600">{hotel.address}</p>}
                <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                    <dt className="text-stone-500">Timezone</dt><dd>{hotel.timezone}</dd>
                    <dt className="text-stone-500">Currency</dt>
                    <dd>{hotel.currency}</dd>
                </dl>
            </Card>
            <Card>
                <h2 className="text-lg font-semibold">Your access</h2>
                <div className="mt-3 flex flex-wrap gap-2">{roles.map((r) => <Badge key={r}>{roleLabel[r]}</Badge>)}</div>
            </Card>
        </div>
    );
}