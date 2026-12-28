import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import type { CustomerBill, CustomerPaymentOptions } from "../api/customerApi";
import { BillPage } from "../pages/BillPage";
import { mockApi } from "./mockApi";

const BILL = "GET /api/v1/customer/bill";
const OPTIONS = "GET /api/v1/customer/payment-options";
const START = "POST /api/v1/customer/payments/online";
const ORDERS = "GET /api/v1/customer/orders";

const bill = (over: Partial<CustomerBill> = {}): CustomerBill => ({
  id: "b1", billNumber: "2612-0007", sessionId: "s1", sessionStatus: "OPEN", tableNumber: "4", currency: "INR",
  lines: [
    { orderId: "o1", customerLabel: "Guest 1", itemName: "Paneer Tikka", variantName: "Full", options: ["Extra mint"], quantity: 2, unitPriceMinor: 25000, lineTotalMinor: 50000, note: null, type: "ITEM" },
    { orderId: "o1", customerLabel: null, itemName: "Platform fee", variantName: null, options: null, quantity: 1, unitPriceMinor: 118, lineTotalMinor: 118, note: null, type: "PLATFORM_FEE" },
  ],
  guests: [{ label: "Guest 1", subtotalMinor: 50000 }],
  subtotalMinor: 50000, platformFeeMinor: 118, discountMinor: 0, serviceChargeMinor: 0, taxMinor: 2500,
  totalMinor: 52618, paidMinor: 0, balanceMinor: 52618, overpaidMinor: 0, taxName: "GST", taxRateBps: 500,
  taxInclusive: false, serviceChargeBps: 0, discounts: [], ordersBilled: 1, ordersInProgress: 0, complete: true,
  revision: 3, updatedAt: "2026-12-26T10:00:00Z", ...over,
});

const options = (over: Partial<CustomerPaymentOptions> = {}): CustomerPaymentOptions => ({
  methods: ["ONLINE", "CASH"], upiId: null, payeeName: null, upiLink: null, partialPaymentsAllowed: false,
  currency: "INR", amountDueMinor: 52618, billComplete: true, paymentTiming: "AFTER_MEAL", ...over,
});

const open = () =>
  render(
    <MemoryRouter>
      <BillPage refreshMs={60_000} pollMs={5} maxPolls={4} />
    </MemoryRouter>,
  );

/** A fake Razorpay window. Tests call `finish()` to act as the guest completing the payment. */
function fakeCheckout() {
  const seen: { options?: Record<string, unknown>; open: ReturnType<typeof vi.fn> } = { open: vi.fn() };
  window.Razorpay = vi.fn(function (this: unknown, opts: Record<string, unknown>) {
    seen.options = opts;
    return { open: seen.open, on: vi.fn() };
  }) as unknown as typeof window.Razorpay;
  return {
    seen,
    finish: () => (seen.options!.handler as () => void)(),
    dismiss: () => ((seen.options!.modal as { ondismiss: () => void }).ondismiss)(),
  };
}

const started = { attemptId: "a1", provider: "RAZORPAY", providerOrderId: "order_X1", keyId: "rzp_test_abc", amountMinor: 52618, currency: "INR", status: "CREATED" };

describe("the bill", () => {
  it("shows the items, a separate platform fee line, the total and the balance", async () => {
    mockApi({ [BILL]: { status: 200, body: bill() }, [OPTIONS]: { status: 200, body: options() } });
    open();

    expect(await screen.findByText(/2 × Paneer Tikka/)).toBeInTheDocument();
    expect(screen.getByText("Extra mint")).toBeInTheDocument();
    expect(screen.getByText("Bill no. 2612-0007")).toBeInTheDocument();
    expect(screen.getByText("Platform fee")).toBeInTheDocument();
    expect(screen.getByText("₹1.18")).toBeInTheDocument();
    // The fee is listed once, in the totals, not as a food item as well.
    expect(screen.getAllByText("Platform fee")).toHaveLength(1);
    expect(screen.getAllByText("₹526.18").length).toBeGreaterThanOrEqual(2); // total and balance due
    expect(screen.getByRole("button", { name: "Pay ₹526.18 online" })).toBeInTheDocument();
  });

  it("shows the real restaurant name, never a made-up one", async () => {
    mockApi({
      [BILL]: { status: 200, body: bill() },
      [OPTIONS]: { status: 200, body: options() },
      "GET /api/v1/customer/menu": { status: 200, body: { hotelId: "h1", hotelName: "Spice Garden", currency: "INR", categories: [] } },
    });
    open();

    expect(await screen.findByText("Spice Garden")).toBeInTheDocument();
    expect(screen.queryByText("Foodies Kitchen")).not.toBeInTheDocument();
  });

  it("offers no online button when online payment is not available for the restaurant", async () => {
    mockApi({
      [BILL]: { status: 200, body: bill() },
      [OPTIONS]: { status: 200, body: options({ methods: ["CASH", "UPI"], upiId: "spice@upi", payeeName: "Spice Garden", upiLink: "upi://pay?pa=spice@upi" }) },
    });
    open();

    expect(await screen.findByText("spice@upi")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /online/ })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open my UPI app" })).toHaveAttribute("href", "upi://pay?pa=spice@upi");
    expect(screen.getByText(/Ask your waiter/)).toBeInTheDocument();
  });

  it("says the bill may grow while orders are still being made", async () => {
    mockApi({ [BILL]: { status: 200, body: bill({ complete: false, ordersInProgress: 1 }) }, [OPTIONS]: { status: 200, body: options({ billComplete: false }) } });
    open();
    expect(await screen.findByText(/bill may grow/)).toBeInTheDocument();
  });

  it("says so when there is no table session", async () => {
    mockApi({ [BILL]: { status: 401, body: { code: "UNAUTHENTICATED", detail: "x" } }, [OPTIONS]: { status: 401, body: { code: "UNAUTHENTICATED", detail: "x" } } });
    open();
    expect(await screen.findByText(/Scan the table QR code/)).toBeInTheDocument();
  });

  it("shows a thank-you instead of the pay buttons once nothing is due", async () => {
    mockApi({ [BILL]: { status: 200, body: bill({ paidMinor: 52618, balanceMinor: 0 }) }, [OPTIONS]: { status: 200, body: options({ amountDueMinor: 0 }) } });
    open();
    expect(await screen.findByText("Paid. Thank you!")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /online/ })).not.toBeInTheDocument();
  });
});

describe("before the food is served", () => {
  const order = { id: "o9", status: "PREPARING", tableNumber: "4", customerLabel: "Guest 1", currency: "INR", subtotalMinor: 50000, createdAt: "2026-12-26T10:00:00Z", paymentSource: "PLATFORM_PAID",
    lines: [{ itemId: "i1", itemName: "Butter Naan", variantName: null, options: [], unitPriceMinor: 5000, quantity: 3, lineTotalMinor: 15000, note: null, status: "ACTIVE", statusNote: null }] };
  // After the meal, items reach the bill only when served, but the platform fee is already on it.
  const feeOnly = bill({ lines: [bill().lines[1]!], subtotalMinor: 0, taxMinor: 0, totalMinor: 118, balanceMinor: 118, ordersBilled: 0, ordersInProgress: 1, complete: false });

  it("shows the items being prepared instead of a bill that is only the platform fee", async () => {
    mockApi({ [BILL]: { status: 200, body: feeOnly }, [OPTIONS]: { status: 200, body: options({ amountDueMinor: 118 }) }, [ORDERS]: { status: 200, body: [order] } });
    open();

    expect(await screen.findByText("Your bill is not ready yet")).toBeInTheDocument();
    expect(screen.getByText(/3 × Butter Naan/)).toBeInTheDocument();
    expect(screen.getByText("Being prepared")).toBeInTheDocument();
    expect(screen.queryByText("Platform fee")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /online/ })).not.toBeInTheDocument();
  });

  it("lists orders still being prepared above a bill that already has served items", async () => {
    mockApi({ [BILL]: { status: 200, body: bill({ ordersInProgress: 1, complete: false }) }, [OPTIONS]: { status: 200, body: options() }, [ORDERS]: { status: 200, body: [order] } });
    open();

    expect(await screen.findByText(/3 × Butter Naan/)).toBeInTheDocument();
    expect(screen.getByText(/2 × Paneer Tikka/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pay ₹526.18 online" })).toBeInTheDocument();
  });
});

describe("paying online", () => {
  it("opens checkout for the exact amount, waits for the server, then shows paid", async () => {
    let paid = false;
    let polls = 0;
    const api = mockApi({
      [BILL]: () => ({ status: 200, body: paid ? bill({ paidMinor: 52618, balanceMinor: 0 }) : bill() }),
      [OPTIONS]: { status: 200, body: options() },
      [START]: { status: 201, body: started },
      "GET /api/v1/customer/payments/online/a1": () => {
        polls += 1;
        if (polls >= 2) paid = true;
        return { status: 200, body: { id: "a1", status: polls >= 2 ? "CAPTURED" : "CREATED" } };
      },
    });
    const checkout = fakeCheckout();
    const ui = userEvent.setup();
    open();

    await ui.click(await screen.findByRole("button", { name: "Pay ₹526.18 online" }));
    await waitFor(() => expect(checkout.seen.open).toHaveBeenCalled());

    expect(checkout.seen.options).toMatchObject({ key: "rzp_test_abc", order_id: "order_X1", amount: 52618, currency: "INR" });
    const start = api.calls.find((c) => c.key === START)!;
    expect(start.body).toEqual({ amountMinor: 52618 });
    expect(start.headers["Idempotency-Key"]).toMatch(/^[\w-]{16,64}$/);

    checkout.finish();
    expect(await screen.findByText("Paid. Thank you!")).toBeInTheDocument();
    expect(polls).toBe(2);
  });

  it("uses the same Idempotency-Key when the guest closes checkout and tries again", async () => {
    const api = mockApi({
      [BILL]: { status: 200, body: bill() },
      [OPTIONS]: { status: 200, body: options() },
      [START]: { status: 200, body: started },
      "GET /api/v1/customer/payments/online/a1": { status: 200, body: { id: "a1", status: "CREATED" } },
    });
    const checkout = fakeCheckout();
    const ui = userEvent.setup();
    open();

    await ui.click(await screen.findByRole("button", { name: "Pay ₹526.18 online" }));
    await waitFor(() => expect(checkout.seen.open).toHaveBeenCalledTimes(1));
    checkout.dismiss();
    await waitFor(() => expect(screen.getByRole("button", { name: "Pay ₹526.18 online" })).toBeEnabled());
    await ui.click(screen.getByRole("button", { name: "Pay ₹526.18 online" }));
    await waitFor(() => expect(checkout.seen.open).toHaveBeenCalledTimes(2));

    const keys = api.calls.filter((c) => c.key === START).map((c) => c.headers["Idempotency-Key"]);
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBe(keys[1]);
  });

  it("tells the guest when the payment failed, and lets them try again", async () => {
    mockApi({
      [BILL]: { status: 200, body: bill() },
      [OPTIONS]: { status: 200, body: options() },
      [START]: { status: 201, body: started },
      "GET /api/v1/customer/payments/online/a1": { status: 200, body: { id: "a1", status: "FAILED" } },
    });
    const checkout = fakeCheckout();
    const ui = userEvent.setup();
    open();
    await ui.click(await screen.findByRole("button", { name: "Pay ₹526.18 online" }));
    await waitFor(() => expect(checkout.seen.open).toHaveBeenCalled());
    checkout.finish();

    expect(await screen.findByText(/payment didn't go through/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pay ₹526.18 online" })).toBeEnabled();
  });

  it("tells the guest not to pay twice when the restaurant needs to check a payment", async () => {
    mockApi({
      [BILL]: { status: 200, body: bill() },
      [OPTIONS]: { status: 200, body: options() },
      [START]: { status: 201, body: started },
      "GET /api/v1/customer/payments/online/a1": { status: 200, body: { id: "a1", status: "NEEDS_REVIEW" } },
    });
    const checkout = fakeCheckout();
    const ui = userEvent.setup();
    open();
    await ui.click(await screen.findByRole("button", { name: "Pay ₹526.18 online" }));
    await waitFor(() => expect(checkout.seen.open).toHaveBeenCalled());
    checkout.finish();

    expect(await screen.findByText(/don't pay again/)).toBeInTheDocument();
  });

  it("does not claim success when the server has not confirmed in time", async () => {
    mockApi({
      [BILL]: { status: 200, body: bill() },
      [OPTIONS]: { status: 200, body: options() },
      [START]: { status: 201, body: started },
      "GET /api/v1/customer/payments/online/a1": { status: 200, body: { id: "a1", status: "CREATED" } },
    });
    const checkout = fakeCheckout();
    const ui = userEvent.setup();
    open();
    await ui.click(await screen.findByRole("button", { name: "Pay ₹526.18 online" }));
    await waitFor(() => expect(checkout.seen.open).toHaveBeenCalled());
    checkout.finish();

    expect(await screen.findByText(/haven't heard back from the bank/)).toBeInTheDocument();
    expect(screen.queryByText("Paid. Thank you!")).not.toBeInTheDocument();
  });

  it("checks a part payment amount before starting anything", async () => {
    const api = mockApi({
      [BILL]: { status: 200, body: bill() },
      [OPTIONS]: { status: 200, body: options({ partialPaymentsAllowed: true }) },
    });
    const ui = userEvent.setup();
    open();
    await ui.click(await screen.findByLabelText("Pay only part of the bill"));
    const amount = screen.getByLabelText("Amount to pay now");
    await ui.clear(amount);
    await ui.type(amount, "0.50");
    await ui.click(screen.getByRole("button", { name: "Pay this amount online" }));

    expect(await screen.findByText(/Enter an amount from ₹1 to ₹526.18/)).toBeInTheDocument();
    expect(api.count(START)).toBe(0);
  });

  it("sends the part amount in paise", async () => {
    const api = mockApi({
      [BILL]: { status: 200, body: bill() },
      [OPTIONS]: { status: 200, body: options({ partialPaymentsAllowed: true }) },
      [START]: { status: 201, body: { ...started, amountMinor: 20000 } },
    });
    const checkout = fakeCheckout();
    const ui = userEvent.setup();
    open();
    await ui.click(await screen.findByLabelText("Pay only part of the bill"));
    const amount = screen.getByLabelText("Amount to pay now");
    await ui.clear(amount);
    await ui.type(amount, "200");
    await ui.click(screen.getByRole("button", { name: "Pay this amount online" }));

    await waitFor(() => expect(checkout.seen.open).toHaveBeenCalled());
    expect(api.calls.find((c) => c.key === START)!.body).toEqual({ amountMinor: 20000 });
  });
});
