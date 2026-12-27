import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { App } from "../App";
import { AuthProvider } from "../auth/AuthContext";
import { hotelA, mockApi, session, user } from "./mockApi";

const BILLING = "/api/v1/hotels/h1/billing-profile";
const empty = { hotelId: "h1", legalName: null, gstin: null, pan: null, billingAddress: null, state: null, contactName: null, contactEmail: null, contactPhone: null, bankName: null, bankAccountHolder: null, bankIfsc: null, bankAccountLast4: null, updatedAt: null };

const routes = (extra = {}) => ({
  "POST /api/v1/auth/refresh": { status: 200, body: session(user) },
  [`GET /api/v1/hotels/h1`]: { status: 200, body: hotelA },
  [`GET /api/v1/hotels/h1/me/permissions`]: { status: 200, body: { roles: ["OWNER"], permissions: ["MANAGE_HOTEL"] } },
  "GET /api/v1/hotels/h1/staff-permissions": { status: 200, body: { waitersMayClearTables: false, cashiersMayAdjustBills: false } },
  "GET /api/v1/hotels/h1/payout-onboarding": { status: 200, body: { hotelId: "h1", linkedAccountId: null, status: "NOT_STARTED", providerActivationStatus: null, message: null, startedAt: null, updatedAt: null, requirements: [] } },
  ...extra,
});

const open = () =>
  render(
    <MemoryRouter initialEntries={["/h/h1/settings/billing"]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );

// The payout card on the same page has its own "State" and "GSTIN" fields, so look inside the billing form only.
const billingForm = () => within(screen.getByRole("button", { name: "Save billing details" }).closest("form")!);

describe("billing details", () => {
  it("shows what is missing for an empty profile", async () => {
    mockApi(routes({ [`GET ${BILLING}`]: { status: 200, body: empty } }));
    open();
    expect(await screen.findByText("Incomplete")).toBeInTheDocument();
    expect(screen.getByText(/Still needed: legal name, billing address, state, contact email/)).toBeInTheDocument();
  });

  it("saves the details trimmed, with identifiers in capitals, and shows the result", async () => {
    const saved = { ...empty, legalName: "Spice Garden LLP", gstin: "29ABCDE1234F1Z5", billingAddress: "12 MG Road", state: "Karnataka", contactEmail: "owner@example.com", updatedAt: "2026-12-24T10:00:00Z" };
    const api = mockApi(routes({ [`GET ${BILLING}`]: { status: 200, body: empty }, [`PATCH ${BILLING}`]: { status: 200, body: saved } }));
    const ui = userEvent.setup();
    open();

    await screen.findByRole("button", { name: "Save billing details" });
    const form = billingForm();
    await ui.type(form.getByLabelText("Legal business name"), "  Spice Garden LLP ");
    await ui.type(form.getByLabelText("GSTIN"), "29abcde1234f1z5");
    await ui.type(form.getByLabelText("Billing address"), "12 MG Road");
    await ui.selectOptions(form.getByLabelText("State"), "Karnataka");
    await ui.type(form.getByLabelText("Contact email"), "owner@example.com");
    await ui.click(screen.getByRole("button", { name: "Save billing details" }));

    expect(await screen.findByText("Billing details saved.")).toBeInTheDocument();
    expect(await screen.findByText("Ready for invoices")).toBeInTheDocument();
    const body = api.calls.find((c) => c.key === `PATCH ${BILLING}`)?.body as Record<string, string>;
    expect(body).toMatchObject({ legalName: "Spice Garden LLP", gstin: "29ABCDE1234F1Z5", state: "Karnataka", pan: "", bankIfsc: "" });
  });

  it("stops a malformed GSTIN before anything is sent", async () => {
    const api = mockApi(routes({ [`GET ${BILLING}`]: { status: 200, body: empty } }));
    const ui = userEvent.setup();
    open();
    await screen.findByRole("button", { name: "Save billing details" });
    await ui.type(billingForm().getByLabelText("GSTIN"), "NOT-A-GSTIN");
    await ui.click(screen.getByRole("button", { name: "Save billing details" }));

    expect(await screen.findByText(/A GSTIN has 15 characters/)).toBeInTheDocument();
    expect(api.count(`PATCH ${BILLING}`)).toBe(0);
  });

  it("warns when the GSTIN belongs to another state", async () => {
    mockApi(routes({ [`GET ${BILLING}`]: { status: 200, body: { ...empty, gstin: "33ABCDE1234F1Z5", state: "Karnataka", legalName: "x", billingAddress: "y", contactEmail: "a@b.co" } } }));
    open();
    expect(await screen.findByText(/starts with 33, which is Tamil Nadu, but the state is Karnataka/)).toBeInTheDocument();
  });

  it("shows a message from the server next to its field", async () => {
    mockApi(routes({
      [`GET ${BILLING}`]: { status: 200, body: empty },
      [`PATCH ${BILLING}`]: { status: 400, body: { code: "VALIDATION_FAILED", detail: "Check the highlighted fields", errors: [{ field: "legalName", message: "size must be between 0 and 150" }] } },
    }));
    const ui = userEvent.setup();
    open();
    await screen.findByRole("button", { name: "Save billing details" });
    await ui.type(billingForm().getByLabelText("Legal business name"), "Spice");
    await ui.click(screen.getByRole("button", { name: "Save billing details" }));
    expect(await screen.findByText("size must be between 0 and 150")).toBeInTheDocument();
  });

  it("offers a retry when the details cannot be loaded", async () => {
    mockApi(routes({ [`GET ${BILLING}`]: { status: 500, body: { code: "INTERNAL_ERROR", detail: "boom" } } }));
    open();
    expect(await screen.findByText(/Something went wrong on our side/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});
