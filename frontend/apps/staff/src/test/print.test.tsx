import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App";
import { AuthProvider } from "../auth/AuthContext";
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

const PRINT = "GET /api/v1/hotels/h1/sessions/s1/bill/print";
const BILL = "GET /api/v1/hotels/h1/sessions/s1/bill";
const PAYMENTS = "GET /api/v1/hotels/h1/sessions/s1/payments";
const PAY = "POST /api/v1/hotels/h1/sessions/s1/payments";

const printable = (over = {}) => ({
  billNumber: "2612-0007", generatedAt: "2026-12-27T10:30:00Z",
  restaurant: { name: "Spice Garden", legalName: "Spice Garden Foods Pvt Ltd", address: "12 MG Road, Bengaluru", phone: "+918012345678", gstin: "29ABCDE1234F1Z5", state: "Karnataka" },
  tableNumber: "1", currency: "INR",
  lines: [{ name: "Paneer Tikka", variant: "Full", options: ["Extra mint"], quantity: 2, unitPriceMinor: 28000, lineTotalMinor: 56000 }],
  subtotalMinor: 56000, discounts: [{ label: "Discount (10%)", amountMinor: 5600 }], discountMinor: 5600,
  serviceChargeBps: 0, serviceChargeMinor: 0, taxName: "GST", taxRateBps: 500, taxInclusive: false, taxMinor: 2520,
  platformFeeMinor: 118, totalMinor: 53038, payments: [], paidMinor: 0, balanceMinor: 53038, paid: false, complete: true, ...over,
});
const staffBill = {
  id: "b1", billNumber: "2612-0007", sessionId: "s1", sessionStatus: "OPEN", tableNumber: "1", currency: "INR",
  lines: [{ orderId: "o1", customerLabel: "Guest 1", itemName: "Paneer Tikka", variantName: null, options: null, quantity: 2, unitPriceMinor: 28000, lineTotalMinor: 56000, note: null, type: "ITEM" }],
  guests: [], subtotalMinor: 56000, platformFeeMinor: 118, discountMinor: 0, serviceChargeMinor: 0, taxMinor: 2800,
  totalMinor: 58918, paidMinor: 0, balanceMinor: 58918, overpaidMinor: 0, taxName: "GST", taxRateBps: 500, taxInclusive: false,
  serviceChargeBps: 0, discounts: [], ordersBilled: 1, ordersInProgress: 0, complete: true, revision: 3, updatedAt: "2026-12-27T10:30:00Z",
};

describe("printing a table bill", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.print = vi.fn();
  });

  it("shows the restaurant, items, charges and what is due, marked BILL", async () => {
    mockApi({ ...cashier, [PRINT]: { status: 200, body: printable() } });
    open("/h/h1/floor/s1/print");
    expect(await screen.findByText("Spice Garden Foods Pvt Ltd")).toBeInTheDocument();
    expect(within(screen.getByRole("article")).getByRole("heading", { name: "Spice Garden" })).toBeInTheDocument();
    expect(screen.getByText("GSTIN: 29ABCDE1234F1Z5")).toBeInTheDocument();
    expect(screen.getByText("Bill no. 2612-0007")).toBeInTheDocument();
    expect(screen.getByText("2 × Paneer Tikka (Full)")).toBeInTheDocument();
    expect(screen.getByText(/Extra mint/)).toBeInTheDocument();
    expect(screen.getByText("Platform fee")).toBeInTheDocument();
    expect(screen.getByText("Balance due")).toBeInTheDocument();
    expect(screen.getByText("BILL")).toBeInTheDocument();
    expect(screen.queryByText("PAID")).not.toBeInTheDocument();
    expect(screen.queryByText("DUPLICATE")).not.toBeInTheDocument();
  });

  it("prints the same dish ordered twice as one row", async () => {
    const dish = { name: "Gobi manchurian dry", variant: "Half", options: null, quantity: 1, unitPriceMinor: 4000, lineTotalMinor: 4000 };
    mockApi({ ...cashier, [PRINT]: { status: 200, body: printable({ lines: [dish, { ...dish, quantity: 2, lineTotalMinor: 8000 }] }) } });
    open("/h/h1/floor/s1/print");
    expect(await screen.findByText("3 × Gobi manchurian dry (Half)")).toBeInTheDocument();
    expect(screen.queryByText("1 × Gobi manchurian dry (Half)")).not.toBeInTheDocument();
  });

  it("marks a settled bill PAID and lists how it was paid", async () => {
    mockApi({
      ...cashier,
      [PRINT]: {
        status: 200,
        body: printable({ paid: true, paidMinor: 53038, balanceMinor: 0, payments: [{ method: "UPI", amountMinor: 53038, at: "2026-12-27T10:40:00Z", reference: "ref1" }] }),
      },
    });
    open("/h/h1/floor/s1/print");
    expect(await screen.findByText("PAID")).toBeInTheDocument();
    expect(screen.getByText("Paid by UPI")).toBeInTheDocument();
    expect(screen.getByText("Paid in full. Thank you!")).toBeInTheDocument();
    expect(screen.queryByText("Balance due")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Print receipt/ })).toBeInTheDocument();
  });

  it("opens the print dialog, and marks the next copies DUPLICATE", async () => {
    mockApi({ ...cashier, [PRINT]: { status: 200, body: printable() } });
    const ui = userEvent.setup();
    open("/h/h1/floor/s1/print");
    await ui.click(await screen.findByRole("button", { name: "Print bill" }));
    expect(window.print).toHaveBeenCalledTimes(1);
    expect(await screen.findByText("DUPLICATE")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Print another copy" })).toBeInTheDocument();
  });

  it("remembers a printed bill, so opening it again is a duplicate", async () => {
    window.localStorage.setItem("staff.printed:h1:s1:bill", "2026-12-27T10:35:00Z");
    mockApi({ ...cashier, [PRINT]: { status: 200, body: printable() } });
    open("/h/h1/floor/s1/print");
    expect(await screen.findByText("DUPLICATE")).toBeInTheDocument();
  });

  it("does not call a fresh paid receipt a duplicate just because the unpaid bill was printed", async () => {
    window.localStorage.setItem("staff.printed:h1:s1:bill", "2026-12-27T10:35:00Z");
    mockApi({ ...cashier, [PRINT]: { status: 200, body: printable({ paid: true, paidMinor: 53038, balanceMinor: 0 }) } });
    open("/h/h1/floor/s1/print");
    expect(await screen.findByText("PAID")).toBeInTheDocument();
    expect(screen.queryByText("DUPLICATE")).not.toBeInTheDocument();
  });

  it("changes the paper size and remembers the choice", async () => {
    mockApi({ ...cashier, [PRINT]: { status: 200, body: printable() } });
    const ui = userEvent.setup();
    open("/h/h1/floor/s1/print");
    expect(await screen.findByRole("button", { name: "A4" })).toHaveAttribute("aria-pressed", "true");
    await ui.click(screen.getByRole("button", { name: "Receipt 80 mm" }));
    expect(screen.getByRole("button", { name: "Receipt 80 mm" })).toHaveAttribute("aria-pressed", "true");
    expect(document.querySelector("style")?.textContent).toContain("size: 80mm auto");
    expect(window.localStorage.getItem("staff.printPaper")).toBe("80mm");
  });

  it("warns when orders are still being prepared", async () => {
    mockApi({ ...cashier, [PRINT]: { status: 200, body: printable({ complete: false }) } });
    open("/h/h1/floor/s1/print");
    expect(await screen.findByText(/still being prepared/)).toBeInTheDocument();
  });

  it("says so when nothing has been served yet", async () => {
    mockApi({ ...cashier, [PRINT]: { status: 200, body: printable({ lines: [], subtotalMinor: 0 }) } });
    open("/h/h1/floor/s1/print");
    expect(await screen.findByText(/nothing to print/)).toBeInTheDocument();
  });

  it("is closed to staff who cannot take payment or deliver", async () => {
    mockApi(as(["KITCHEN"], ["KITCHEN_OPERATE"]));
    open("/h/h1/floor/s1/print");
    expect(await screen.findByText(/do not have access to table bills/)).toBeInTheDocument();
  });

  it("is reachable from the table bill with a Print bill button", async () => {
    mockApi({ ...cashier, [BILL]: { status: 200, body: staffBill }, [PAYMENTS]: { status: 200, body: [] }, [PRINT]: { status: 200, body: printable() } });
    const ui = userEvent.setup();
    open("/h/h1/floor/s1");
    await ui.click(await screen.findByRole("link", { name: /Print bill/ }));
    expect(await screen.findByText("GSTIN: 29ABCDE1234F1Z5")).toBeInTheDocument();
  });

  it("shows the same dish ordered again by the same guest as one row on the table bill", async () => {
    const row = { ...staffBill.lines[0]!, itemName: "Gobi manchurian dry", variantName: "Half", quantity: 1, unitPriceMinor: 4000, lineTotalMinor: 4000 };
    mockApi({
      ...cashier,
      [BILL]: { status: 200, body: { ...staffBill, lines: [row, { ...row, orderId: "o2" }, { ...row, orderId: "o3", quantity: 2, lineTotalMinor: 8000 }] } },
      [PAYMENTS]: { status: 200, body: [] },
    });
    open("/h/h1/floor/s1");
    expect(await screen.findByText("4 × Gobi manchurian dry (Half)")).toBeInTheDocument();
  });

  it("offers to print the receipt right after a payment is recorded", async () => {
    const paid = { ...staffBill, paidMinor: 58918, balanceMinor: 0 };
    let recorded = false;
    mockApi({
      ...cashier,
      [BILL]: () => ({ status: 200, body: recorded ? paid : staffBill }),
      [PAYMENTS]: { status: 200, body: [] },
      [PAY]: () => { recorded = true; return { status: 201, body: { payment: { id: "p1" }, currency: "INR", totalMinor: 58918, paidMinor: 58918, balanceMinor: 0, overpaidMinor: 0 } }; },
    });
    const ui = userEvent.setup();
    open("/h/h1/floor/s1");
    await ui.click(await screen.findByRole("button", { name: "Record payment" }));
    expect(await screen.findByRole("link", { name: "Print receipt" })).toBeInTheDocument();
  });
});
