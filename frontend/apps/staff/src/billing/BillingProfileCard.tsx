import type {BillingProfile} from "@qr/api";
import {useState} from "react";
import {Alert, Badge, Card} from "@qr/ui";
import {billingProfile} from "../api";
import {describeError} from "../errors";
import {useLoad} from "../hooks/useLoad";
import {BillingProfileForm} from "./BillingProfileForm";
import { fromProfile, missingForInvoices } from "./billingRules";

interface Props{
    hotelId: string;
}



export const BillingProfileCard = ({hotelId}: Props) => {
    
    const profile = useLoad(() => billingProfile.get(hotelId), `billing-profile:${hotelId}`);

    const [saved, setSaved] = useState<BillingProfile>();
    const current = saved ?? profile.data;
    const missing = current ? missingForInvoices(fromProfile(current)) : [];

    return (
        <Card className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                    <h2 className="text-lg font-semibold">Billing details</h2>
                    <p className="mt-1 text-sm text-stone-600">
                        Printed on your statements and on the platform-fee invoices we issue to this restaurant
                    </p>
                </div>
                {current && (
                    <Badge tone={missing.length === 0 ? "success" : "warning"}>
                        {missing.length === 0 ? "Ready for invoices" : "Incomplete"}
                    </Badge>
                )}
            </div>

            {profile.loading && (
                <p role="status" className="text-sm text-stone-600">Loading billing details...</p>
            )}

            {profile.error !== undefined && (
                <Alert tone="error">
                    {describeError(profile.error)}
                    <button type="button" className="ml-2 underline" onClick={profile.reload}>Try again</button>
                </Alert>
            )}

            {profile.data && current && (
                <>
                    {missing.length > 0 && (
                        <Alert tone="info">Still needed: {missing.join(", ")}.</Alert>
                    )}
                    <BillingProfileForm
                        hotelId={hotelId}
                        initial={profile.data}
                        onSaved={setSaved}
                    />
                </>
            )}
        </Card>
    );
}
