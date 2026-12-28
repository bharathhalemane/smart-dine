import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { App } from "../App";
import { AuthProvider } from "../auth/AuthContext";
import { percentToBps } from "../floor/DiscountForm";
import { hotelA, mockApi, session } from "./mockApi";

function open(path: string) {
  return render(
    <StrictMode>
      <MemoryRouter initialEntries={[path]}>
        <AuthProvider>
          <App />
        </AuthProvider>
      </MemoryRouter>
    </StrictMode>,
  );
}

const as = (roles: string[], permissions: string[]) => ({
  "POST /api/v1/auth/refresh": { status: 200, body: session() },
  "GET /api/v1/hotels/h1": { status: 200, body: hotelA },
  "GET /api/v1/hotels/h1/me/permissions": { status: 200, body: { roles, permissions } },
});
const cashier = as(["CASHIER"], ["TAKE_PAYMENT"]);
const manager = as(["MANAGER"], ["TAKE_PAYMENT", "DELIVER_ORDERS", "ADJUST_BILL"]);

const FLOOR = "GET /api/v1/hotels/h1/floor";
const BILL = "GET /api/v1/hotels/h1/sessions/s1/bill";
const PAYMENTS = "GET /api/v1/hotels/h1/sessions/s1/payments";
const PAY = "POST /api/v1/hotels/h1/sessions/s1/payments";
const DISCOUNT = "POST /api/v1/hotels/h1/sessions/s1/bill/discounts";

const tableRow = (over = {}) => ({ tableId: "t1", number: "1", capacity: 4, section: null, state: "OCCUPIED", sessionId: "s1", sessionOpenedAt: "2026-12-27T10:00:00Z", ...over });
const bill = (over = {}) => ({
  id: "b1", billNumber: "2612-0007", sessionId: "s1", sessionStatus: "OPEN", tableNumber: "1", currency: "INR",
  lines: [
    { orderId: "o1", customerLabel: "Guest 1", itemName: "Paneer Tikka", variantName: null, options: null, quantity: 2, unitPriceMinor: 28000, lineTotalMinor: 56000, note: null, type: "ITEM" },
  ],
  guests: [], subtotalMinor: 56000, platformFeeMinor: 118, discountMinor: 0, serviceChargeMinor: 0, taxMinor: 2800,
  totalMinor: 58918, paidMinor: 0, balanceMinor: 58918, overpaidMinor: 0, taxName: "GST", taxRateBps: 500, taxInclusive: false,
  serviceChargeBps: 0, discounts: [], ordersBilled: 1, ordersInProgress: 0, complete: true, revision: 3, updatedAt: "2026-12-27T10:30:00Z", ...over,
});
const receipt = { payment: { id: "p1" }, currency: "INR", totalMinor: 58918, paidMinor: 58918, balanceMinor: 0, overpaidMinor: 0 };

describe("tables and bills", () => {
  it("lists the tables with their state and opens the one that has guests", async () => {
    mockApi({
      ...cashier,
      [FLOOR]: { status: 200, body: [tableRow(), tableRow({ tableId: "t2", number: "2", state: "FREE", sessionId: null, sessionOpenedAt: null })] },
      [BILL]: { status: 200, body: bill() },
      [PAYMENTS]: { status: 200, body: [] },
    });
    const ui = userEvent.setup();
    open("/h/h1/floor");
    expect(await screen.findByText("Table 2")).toBeInTheDocument();
    expect(screen.getByText("Free")).toBeInTheDocument();
    expect(screen.getByText("Occupied")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Table 2 bill" })).not.toBeInTheDocument();
    await ui.click(screen.getByRole("link", { name: "Table 1 bill" }));
    expect(await screen.findByText("Bill no. 2612-0007")).toBeInTheDocument();
  });

  it("is closed to staff who cannot take payment or deliver", async () => {
    mockApi(as(["KITCHEN"], ["KITCHEN_OPERATE"]));
    open("/h/h1/floor");
    expect(await screen.findByText(/do not have access to table bills/)).toBeInTheDocument();
  });

  it("shows the served items, the separate platform fee and what is due", async () => {
    mockApi({ ...cashier, [BILL]: { status: 200, body: bill() }, [PAYMENTS]: { status: 200, body: [] } });
    open("/h/h1/floor/s1");
    expect(await screen.findByText((_, el) => el?.tagName === "P" && /2\s*\S\s*Paneer Tikka/.test(el.textContent ?? ""))).toBeInTheDocument();
    expect(screen.getByText("Platform fee")).toBeInTheDocument();
    expect(screen.getByText("Balance due")).toBeInTheDocument();
    expect(screen.getAllByText("₹589.18").length).toBeGreaterThanOrEqual(2);
  });

  it("says when food is still being prepared", async () => {
    mockApi({ ...cashier, [BILL]: { status: 200, body: bill({ complete: false, ordersInProgress: 2 }) }, [PAYMENTS]: { status: 200, body: [] } });
    open("/h/h1/floor/s1");
    expect(await screen.findByText(/2 orders are still being prepared/)).toBeInTheDocument();
  });

  it("records a cash payment for the balance, once, and sends an idempotency key", async () => {
    let paid = false;
    const api = mockApi({
      ...cashier,
      [BILL]: () => ({ status: 200, body: paid ? bill({ paidMinor: 58918, balanceMinor: 0 }) : bill() }),
      [PAYMENTS]: { status: 200, body: [] },
      [PAY]: (_body: unknown, headers: Record<string, string>) => { paid = true; expect(headers["Idempotency-Key"]).toBeTruthy(); return { status: 201, body: receipt }; },
    });
    const ui = userEvent.setup();
    open("/h/h1/floor/s1");
    expect(await screen.findByLabelText("Amount received (₹)")).toHaveValue("589.18");
    await ui.click(screen.getByRole("button", { name: "Record payment" }));
    expect(await screen.findByText("Nothing due")).toBeInTheDocument();
    expect(api.calls.find((c) => c.key === PAY)?.body).toEqual({ method: "CASH", amountMinor: 58918 });
    expect(api.count(PAY)).toBe(1);
  });

  it("will not send a payment with a bad amount", async () => {
    const api = mockApi({ ...cashier, [BILL]: { status: 200, body: bill() }, [PAYMENTS]: { status: 200, body: [] } });
    const ui = userEvent.setup();
    open("/h/h1/floor/s1");
    const amount = await screen.findByLabelText("Amount received (₹)");
    await ui.clear(amount);
    await ui.type(amount, "abc");
    await ui.click(screen.getByRole("button", { name: "Record payment" }));
    expect(await screen.findByText("Enter an amount like 250 or 250.50.")).toBeInTheDocument();
    expect(api.count(PAY)).toBe(0);
  });

  it("shows the server's refusal when a payment cannot be recorded", async () => {
    mockApi({
      ...cashier, [BILL]: { status: 200, body: bill() }, [PAYMENTS]: { status: 200, body: [] },
      [PAY]: { status: 409, body: { code: "CONFLICT", detail: "This table has already been cleared" } },
    });
    const ui = userEvent.setup();
    open("/h/h1/floor/s1");
    await ui.click(await screen.findByRole("button", { name: "Record payment" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("already been cleared");
  });

  it("adds a percentage discount in basis points, with its reason", async () => {
    const api = mockApi({
      ...manager, [BILL]: { status: 200, body: bill() }, [PAYMENTS]: { status: 200, body: [] },
      [DISCOUNT]: { status: 201, body: bill() },
    });
    const ui = userEvent.setup();
    open("/h/h1/floor/s1");
    await ui.type(await screen.findByLabelText("Percentage"), "10");
    await ui.type(screen.getByLabelText("Reason"), "Birthday guest");
    await ui.click(screen.getByRole("button", { name: "Add discount" }));
    await waitFor(() => expect(api.count(DISCOUNT)).toBe(1));
    expect(api.calls.find((c) => c.key === DISCOUNT)?.body).toEqual({ type: "PERCENT", value: 1000, reason: "Birthday guest" });
  });

  it("asks for a reason before adding a discount", async () => {
    const api = mockApi({ ...manager, [BILL]: { status: 200, body: bill() }, [PAYMENTS]: { status: 200, body: [] } });
    const ui = userEvent.setup();
    open("/h/h1/floor/s1");
    await ui.type(await screen.findByLabelText("Percentage"), "10");
    await ui.click(screen.getByRole("button", { name: "Add discount" }));
    expect(await screen.findByText("Say why, in at least 3 letters.")).toBeInTheDocument();
    expect(api.count(DISCOUNT)).toBe(0);
  });

  it("does not offer discounts to someone who cannot adjust the bill", async () => {
    mockApi({ ...cashier, [BILL]: { status: 200, body: bill() }, [PAYMENTS]: { status: 200, body: [] } });
    open("/h/h1/floor/s1");
    await screen.findByRole("button", { name: "Record payment" });
    expect(screen.queryByRole("button", { name: "Add discount" })).not.toBeInTheDocument();
  });

  it("lists recorded payments and offers no payment form once everything is paid", async () => {
    mockApi({
      ...cashier, [BILL]: { status: 200, body: bill({ paidMinor: 58918, balanceMinor: 0 }) },
      [PAYMENTS]: { status: 200, body: [{ id: "p1", method: "UPI", amountMinor: 58918, status: "RECORDED", reference: "UTR123", note: null, payerLabel: null, receivedByUserId: "u1", receivedAt: "2026-12-27T10:40:00Z", voidedAt: null, voidReason: null, paymentSource: "DIRECT" }] },
    });
    open("/h/h1/floor/s1");
    const list = within(await screen.findByRole("heading", { name: "Payments" }).then((h) => h.closest("div")!));
    expect(list.getByText("UPI")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Record payment" })).not.toBeInTheDocument();
    expect(screen.getByText("Nothing due")).toBeInTheDocument();
  });
});

describe("the percentage typed for a discount", () => {
  it("becomes basis points", () => {
    expect(percentToBps("10")).toBe(1000);
    expect(percentToBps("2.5")).toBe(250);
    expect(percentToBps("100")).toBe(10000);
  });
  it("rejects anything else", () => {
    for (const bad of ["", "0", "100.01", "101", "-5", "ten", "1.234"]) expect(percentToBps(bad)).toBeNull();
  });
});
