import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { App } from "../App";
import { AuthProvider } from "../auth/AuthContext";
import { METHOD_ORDER, toggleMethod, validate } from "../payments/paymentRules";
import { hotelA, mockApi, session, user } from "./mockApi";

const SETTINGS = "/api/v1/hotels/h1/payments/settings";
const cashOnly = { enabledMethods: ["CASH"], upiId: null, payeeName: null, partialPaymentsAllowed: false, paymentTiming: "AFTER_MEAL", updatedAt: null };

const routes = (extra = {}, roles = ["OWNER"]) => ({
  "POST /api/v1/auth/refresh": { status: 200, body: session(user) },
  "GET /api/v1/hotels/h1": { status: 200, body: hotelA },
  "GET /api/v1/hotels/h1/me/permissions": { status: 200, body: { roles, permissions: ["MANAGE_HOTEL"] } },
  [`GET ${SETTINGS}`]: { status: 200, body: cashOnly },
  ...extra,
});

const open = () =>
  render(
    <MemoryRouter initialEntries={["/h/h1/settings/payments"]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );

const save = () => screen.getByRole("button", { name: "Save payment settings" });

describe("payment settings", () => {
  it("shows the saved settings, cash only by default", async () => {
    mockApi(routes());
    open();
    expect(await screen.findByRole("switch", { name: "Cash" })).toBeChecked();
    expect(screen.getByRole("switch", { name: "UPI to your account" })).not.toBeChecked();
    expect(screen.getByRole("switch", { name: "Pay online" })).not.toBeChecked();
    expect(screen.getByRole("radio", { name: /After the meal/ })).toBeChecked();
    expect(screen.queryByLabelText("UPI id")).not.toBeInTheDocument();
  });

  it("is a tab in Settings", async () => {
    mockApi(routes());
    open();
    expect(await screen.findByRole("link", { name: "Payments" })).toBeInTheDocument();
  });

  it("turns on online payment and UPI and saves in a fixed order", async () => {
    const saved = { ...cashOnly, enabledMethods: ["CASH", "UPI", "ONLINE"], upiId: "spicegarden@okbank", payeeName: "Spice Garden", paymentTiming: "BEFORE_FOOD", partialPaymentsAllowed: true };
    const api = mockApi(routes({ [`PUT ${SETTINGS}`]: { status: 200, body: saved } }));
    const ui = userEvent.setup();
    open();

    await ui.click(await screen.findByRole("switch", { name: "Pay online" }));
    await ui.click(screen.getByRole("switch", { name: "UPI to your account" }));
    await ui.type(screen.getByLabelText("UPI id"), " spicegarden@okbank ");
    await ui.type(screen.getByLabelText("Name the UPI id is registered under"), "Spice Garden");
    await ui.click(screen.getByRole("switch", { name: "Allow part payments" }));
    await ui.click(screen.getByRole("radio", { name: /Before the food is made/ }));
    await ui.click(save());

    expect(await screen.findByText("Payment settings saved.")).toBeInTheDocument();
    const body = api.calls.find((c) => c.key === `PUT ${SETTINGS}`)?.body;
    expect(body).toEqual({
      enabledMethods: ["CASH", "UPI", "ONLINE"],
      upiId: "spicegarden@okbank",
      payeeName: "Spice Garden",
      partialPaymentsAllowed: true,
      paymentTiming: "BEFORE_FOOD",
    });
  });

  it("asks for the UPI id and name before saving, without calling the server", async () => {
    const api = mockApi(routes());
    const ui = userEvent.setup();
    open();
    await ui.click(await screen.findByRole("switch", { name: "UPI to your account" }));
    await ui.click(save());
    expect(await screen.findByText("Enter the UPI id guests will pay to.")).toBeInTheDocument();
    expect(screen.getByText("Enter the name the UPI id is registered under.")).toBeInTheDocument();
    expect(api.calls.some((c) => c.key.startsWith("PUT"))).toBe(false);
  });

  it("rejects a malformed UPI id", async () => {
    mockApi(routes());
    const ui = userEvent.setup();
    open();
    await ui.click(await screen.findByRole("switch", { name: "UPI to your account" }));
    await ui.type(screen.getByLabelText("UPI id"), "not-a-upi-id");
    await ui.type(screen.getByLabelText("Name the UPI id is registered under"), "Spice Garden");
    await ui.click(save());
    expect(await screen.findByText("A UPI id looks like name@bank.")).toBeInTheDocument();
  });

  it("does not let every way to pay be switched off", async () => {
    const api = mockApi(routes());
    const ui = userEvent.setup();
    open();
    await ui.click(await screen.findByRole("switch", { name: "Cash" }));
    await ui.click(save());
    expect(await screen.findByText("Choose at least one way to pay.")).toBeInTheDocument();
    expect(api.calls.some((c) => c.key.startsWith("PUT"))).toBe(false);
  });

  it("shows the server's reason, for example when online payment is not set up on the platform", async () => {
    mockApi(routes({ [`PUT ${SETTINGS}`]: { status: 400, body: { code: "VALIDATION_FAILED", detail: "Platform Razorpay is not configured yet" } } }));
    const ui = userEvent.setup();
    open();
    await ui.click(await screen.findByRole("switch", { name: "Pay online" }));
    await ui.click(save());
    expect(await screen.findByText("Platform Razorpay is not configured yet")).toBeInTheDocument();
    expect(screen.queryByText("Payment settings saved.")).not.toBeInTheDocument();
  });

  it("explains a timing change that is blocked by unpaid orders", async () => {
    mockApi(routes({ [`PUT ${SETTINGS}`]: { status: 409, body: { code: "CONFLICT", detail: "Some orders are still waiting for payment. Settle or cancel them before changing when guests pay" } } }));
    const ui = userEvent.setup();
    open();
    await ui.click(await screen.findByRole("radio", { name: /Before the food is made/ }));
    await ui.click(save());
    expect(await screen.findByText(/still waiting for payment/)).toBeInTheDocument();
  });

  it("is for the owner only", async () => {
    mockApi(routes({}, ["CASHIER"]));
    open();
    expect(await screen.findByText(/Only the owner can change/)).toBeInTheDocument();
  });
});

describe("payment rules", () => {
  it("keeps methods in a fixed order when toggled", () => {
    expect(toggleMethod(["CASH", "ONLINE"], "UPI", true)).toEqual(["CASH", "UPI", "ONLINE"]);
    expect(toggleMethod(["CASH", "UPI"], "CASH", false)).toEqual(["UPI"]);
    expect(METHOD_ORDER).toEqual(["CASH", "UPI", "CARD", "ONLINE"]);
  });

  it("only asks for UPI details when UPI is on, but always checks a typed UPI id", () => {
    const base = { methods: ["CASH" as const], upiId: "", payeeName: "", partialPaymentsAllowed: false, paymentTiming: "AFTER_MEAL" as const };
    expect(validate(base)).toEqual({});
    expect(validate({ ...base, upiId: "bad" }).upiId).toBeDefined();
    expect(validate({ ...base, methods: ["UPI"] })).toMatchObject({ upiId: expect.any(String), payeeName: expect.any(String) });
    expect(validate({ ...base, methods: ["UPI"], upiId: "a.b@okbank", payeeName: "A B" })).toEqual({});
  });
});
