import { useCallback, useEffect, useState } from "react";
import type {
    RouteOnboardingStatus,
    RouteOnboardingView,
    StartRouteOnboardingInput,
} from "@qr/api";
import { Alert, Button, Card } from "@qr/ui";
import { routeOnboarding } from "../api";
import { describeError } from "../errors";
import { useHotel } from "../hotel/HotelContext";
import { RouteOnboardingForm } from "./RouteOnboardingForm";
import { ApiError } from "@qr/api";

const labels: Record<RouteOnboardingStatus, string> = {
    NOT_STARTED: "Not started",
    READY_TO_CREATE_ACCOUNT: "Ready to continue",
    CREATING_ACCOUNT: "Creating linked account",
    ACCOUNT_CREATED: "Linked account created",
    CREATING_STAKEHOLDER: "Adding owner details",
    STAKEHOLDER_CREATED: "Owner details added",
    REQUESTING_ROUTE_PRODUCT: "Requesting Route",
    ROUTE_REQUESTED: "Submitting settlement details",
    UPDATING_SETTLEMENT: "Submitting settlement details",
    UNDER_REVIEW: "Under review",
    NEEDS_CLARIFICATION: "More information required",
    ACTIVATED: "Active",
    SUSPENDED: "Suspended",
    NEEDS_MANUAL_REVIEW: "Needs platform review",
    MANUALLY_LINKED: "Configured by platform admin",
    RESUBMITTING_CLARIFICATION: "Submitting correction",
};

const canSubmitStatuses = new Set<RouteOnboardingStatus>([
    "NOT_STARTED",
    "READY_TO_CREATE_ACCOUNT",
    "ACCOUNT_CREATED",
    "STAKEHOLDER_CREATED",
    "ROUTE_REQUESTED",
    "NEEDS_CLARIFICATION"
]);

function messageFor(status: RouteOnboardingStatus): string {
    switch (status) {
        case "NOT_STARTED":
            return "Add the restaurant and settlement details to set up payouts.";
        case "UNDER_REVIEW":
            return "Razorpay is reviewing the restaurant account. Refresh this status later.";
        case "ACTIVATED":
            return "Route is active. The payout account is ready.";
        case "SUSPENDED":
            return "Razorpay has suspended this Route account. Contact the platform administrator.";
        case "NEEDS_MANUAL_REVIEW":
            return "The result of a Razorpay request is uncertain. Do not submit again; contact the platform administrator.";
        case "MANUALLY_LINKED":
            return "A platform administrator has already linked a payout account.";
        case "NEEDS_CLARIFICATION":
            return "Review Razorpay's requested corrections below, update the details, and submit them again.";
        case "CREATING_ACCOUNT":
        case "CREATING_STAKEHOLDER":
        case "REQUESTING_ROUTE_PRODUCT":
        case "UPDATING_SETTLEMENT":
        case "RESUBMITTING_CLARIFICATION":
            return "An onboarding request is in progress. Refresh to see its latest status.";
        default:
            return "Continue the saved onboarding request to finish setup.";
    }
}

interface RouteOnboardingCardProps {
    hotelId: string;
}

 const describeSubmitError = (error: unknown): string => {
        if (error instanceof ApiError && error.fieldErrors.length > 0) {
            return `${describeError(error)}: ${error.fieldErrors.map((e) => `${e.field} ${e.message}`).join("; ")}`;
        }
        return describeError(error);
    };

export function RouteOnboardingCard({ hotelId }: RouteOnboardingCardProps) {
    const { hotel } = useHotel();
    const [view, setView] = useState<RouteOnboardingView>();
    const [loadingStatus, setLoadingStatus] = useState(true);
    const [saving, setSaving] = useState(false);
    const [loadError, setLoadError] = useState("");
    const [submitError, setSubmitError] = useState("");

    const refresh = useCallback(async () => {
        setLoadingStatus(true);
        setLoadError("");
        try {
            setView(await routeOnboarding.status(hotelId));
        } catch (error) {
            setLoadError(describeError(error));
        } finally {
            setLoadingStatus(false);
        }
    }, [hotelId]);

    useEffect(() => {
        void refresh();
    }, [refresh]);

    const submit = async (input: StartRouteOnboardingInput) => {
        setSaving(true);
        setSubmitError("");
        try {
            const updatedView = 
                view?.status === "NEEDS_CLARIFICATION"
                    ? await routeOnboarding.resubmitClarification(hotelId, input) : await routeOnboarding.start(hotelId, input);
            
            setView(updatedView);
        } catch (error) {
            setSubmitError(describeSubmitError(error));
            // Reload in case the server saved progress before returning the error.
            await refresh();
        } finally {
            setSaving(false);
        }
    };

    const status = view?.status ?? "NOT_STARTED";
    const showForm = canSubmitStatuses.has(status);

   

    return (
        <Card className="space-y-4">
            <div>
                <h2 className="text-lg font-semibold">Restaurant payouts</h2>
                <p className="mt-1 text-sm text-stone-600">
                    Set up the linked account that receives the restaurant's payout.
                </p>
            </div>

            {loadingStatus && !view && (
                <p role="status" className="text-sm text-stone-600">
                    Loading payout setup…
                </p>
            )}

            

            {loadError && (
                <Alert tone="error">
                    {loadError}
                    <button
                        type="button"
                        className="ml-2 underline"
                        onClick={() => void refresh()}
                    >
                        Try again
                    </button>
                </Alert>
            )}

            {view && (
                <section className="space-y-2">
                    <p className="font-medium text-stone-900">
                        Status: {labels[view.status]}
                    </p>
                    <Alert
                        tone={
                            view.status === "NEEDS_CLARIFICATION" ||
                            view.status === "NEEDS_MANUAL_REVIEW" ||
                            view.status === "SUSPENDED"
                                ? "error"
                                : "info"
                        }
                    >
                        {view.message || messageFor(view.status)}
                    </Alert>
                    {view.status === "NEEDS_CLARIFICATION" &&
    view.requirements?.length > 0 && (
        <section className="rounded-lg border border-amber-200 bg-amber-50 p-3">
            <h3 className="font-medium text-amber-950">
                Requested corrections
            </h3>

            <ul className="mt-2 list-disc space-y-2 pl-5 text-sm text-amber-900">
                {view.requirements.map((requirement, index) => (
                    <li
                        key={`${requirement.fieldReference}-${index}`}
                    >
                        <p>{requirement.description}</p>
                        <p className="mt-1 text-xs text-amber-800">
                            Field: {requirement.fieldReference}
                        </p>
                    </li>
                ))}
            </ul>
        </section>
    )}
                    {view.linkedAccountId && view.status === "ACTIVATED" && (
                        <p className="text-xs text-stone-500">
                            Linked account: {view.linkedAccountId}
                        </p>
                    )}
                    <Button
                        variant="secondary"
                        onClick={() => void refresh()}
                        loading={loadingStatus}
                    >
                        Refresh status
                    </Button>
                </section>
            )}

            {submitError && <Alert tone="error">{submitError}</Alert>}

            {showForm && (
                <RouteOnboardingForm
                    loading={saving}
                    submitLabel={
                        status === "NEEDS_CLARIFICATION" 
                        ? "Submit corrections"
                        : status === "NOT_STARTED"
                            ? "Start payout setup"
                            : "Continue payout setup"
                    }
                    onSubmit={submit}
                />
            )}

            <p className="text-xs text-stone-500">
                {hotel.name} payout information is sent to Razorpay for verification.
            </p>
        </Card>
    );
}