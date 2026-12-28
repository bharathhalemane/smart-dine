import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { App } from "../App";
import { AuthProvider } from "../auth/AuthContext";
import { waited } from "../waiter/ReadyToServe";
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
const waiterRole = as(["WAITER"], ["DELIVER_ORDERS"]);
const waiterWhoClears = as(["WAITER"], ["DELIVER_ORDERS", "CLEAR_TABLE"]);
const manager = as(["MANAGER"], ["DELIVER_ORDERS", "CLEAR_TABLE", "MANAGE_TABLES"]);

const TASKS = "GET /api/v1/hotels/h1/waiter/tasks";
const PICKUP = "POST /api/v1/hotels/h1/waiter/orders/o1/pickup";
const DROP = "POST /api/v1/hotels/h1/waiter/orders/o1/drop";
const DELIVER = "POST /api/v1/hotels/h1/waiter/orders/o1/deliver";
const ASSIGNMENTS = "GET /api/v1/hotels/h1/waiter-assignments";
const CLAIM = "POST /api/v1/hotels/h1/tables/t2/waiter/claim";
const RELEASE = "POST /api/v1/hotels/h1/tables/t1/waiter/release";
const TO_CLEAR = "GET /api/v1/hotels/h1/waiter/tables/to-clear";
const CLEAR = "POST /api/v1/hotels/h1/waiter/tables/t1/clear";

const line = { itemId: "i1", itemName: "Paneer Tikka", variantName: "Full", options: [{ optionName: "Extra mint", priceMinor: 0 }], unitPriceMinor: 28000, quantity: 2, lineTotalMinor: 56000, note: "no onion", status: "ACTIVE", statusNote: null };
const task = (over = {}) => ({
  orderId: "o1", tableId: "t1", tableNumber: "4", customerLabel: "Guest 1", lines: [line], readyAt: "2026-12-28T10:00:00Z",
  waitingSeconds: 130, waiterUserId: "u1", waiterName: "Asha", mine: true, unassigned: false,
  pickedUpByUserId: null, pickedUpByName: null, pickedUpAt: null, carriedByMe: false, ...over,
});
const action = { orderId: "o1", status: "READY", tableNumber: "4", customerLabel: "Guest 1", pickedUpByUserId: "u1", pickedUpByName: "Asha", pickedUpAt: "2026-12-28T10:03:00Z" };

describe("ready to serve", () => {
  it("lists what is ready with the table, items, notes and how long it has waited", async () => {
    mockApi({ ...waiterRole, [TASKS]: { status: 200, body: [task()] } });
    open("/h/h1/service");
    expect(await screen.findByText("Table 4")).toBeInTheDocument();
    expect(screen.getByText(/2 × Paneer Tikka/)).toBeInTheDocument();
    expect(screen.getByText(/Extra mint/)).toBeInTheDocument();
    expect(screen.getByText("“no onion”")).toBeInTheDocument();
    expect(screen.getByText("2 min")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Ready to serve (1)" })).toBeInTheDocument();
  });

  it("says so when nothing is ready", async () => {
    mockApi({ ...waiterRole, [TASKS]: { status: 200, body: [] } });
    open("/h/h1/service");
    expect(await screen.findByText("Nothing to serve right now")).toBeInTheDocument();
  });

  it("is only for waiters", async () => {
    mockApi(as(["KITCHEN"], ["KITCHEN_OPERATE"]));
    open("/h/h1/service");
    expect(await screen.findByText("This screen is for waiters.")).toBeInTheDocument();
  });

  it("picks an order up and shows it as carried by you", async () => {
    let carried = false;
    const api = mockApi({
      ...waiterRole,
      [TASKS]: () => ({ status: 200, body: [task(carried ? { pickedUpByUserId: "u1", pickedUpByName: "Asha", carriedByMe: true } : {})] }),
      [PICKUP]: () => { carried = true; return { status: 200, body: action }; },
    });
    const ui = userEvent.setup();
    open("/h/h1/service");
    await ui.click(await screen.findByRole("button", { name: "I'll take it" }));
    expect(await screen.findByText("You are carrying this.")).toBeInTheDocument();
    expect(api.count(PICKUP)).toBe(1);
    expect(screen.getByRole("button", { name: "Put back" })).toBeInTheDocument();
  });

  it("puts an order back", async () => {
    const api = mockApi({
      ...waiterRole,
      [TASKS]: { status: 200, body: [task({ pickedUpByUserId: "u1", carriedByMe: true })] },
      [DROP]: { status: 204 },
    });
    const ui = userEvent.setup();
    open("/h/h1/service");
    await ui.click(await screen.findByRole("button", { name: "Put back" }));
    await waitFor(() => expect(api.count(DROP)).toBe(1));
  });

  it("marks an order delivered", async () => {
    const api = mockApi({
      ...waiterRole,
      [TASKS]: { status: 200, body: [task()] },
      [DELIVER]: { status: 200, body: { ...action, status: "DELIVERED" } },
    });
    const ui = userEvent.setup();
    open("/h/h1/service");
    await ui.click(await screen.findByRole("button", { name: "Delivered" }));
    await waitFor(() => expect(api.count(DELIVER)).toBe(1));
  });

  it("shows the server's message when a colleague got there first", async () => {
    mockApi({
      ...waiterRole, [TASKS]: { status: 200, body: [task()] },
      [PICKUP]: { status: 409, body: { code: "CONFLICT", detail: "This order is already being carried by Ravi" } },
    });
    const ui = userEvent.setup();
    open("/h/h1/service");
    await ui.click(await screen.findByRole("button", { name: "I'll take it" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("already being carried by Ravi");
  });

  it("leaves an order carried by a colleague alone, but a manager may still deliver it", async () => {
    const carried = task({ pickedUpByUserId: "u2", pickedUpByName: "Ravi", carriedByMe: false });
    mockApi({ ...waiterRole, [TASKS]: { status: 200, body: [carried] } });
    open("/h/h1/service");
    expect(await screen.findByText("Ravi is carrying this.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delivered" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "I'll take it" })).not.toBeInTheDocument();
  });

  it("lets a manager deliver an order a colleague is carrying", async () => {
    mockApi({ ...manager, [TASKS]: { status: 200, body: [task({ pickedUpByUserId: "u2", pickedUpByName: "Ravi" })] } });
    open("/h/h1/service");
    expect(await screen.findByRole("button", { name: "Delivered" })).toBeInTheDocument();
  });

  it("asks for everyone's orders when switched", async () => {
    const api = mockApi({ ...waiterRole, [TASKS]: { status: 200, body: [] } });
    const ui = userEvent.setup();
    open("/h/h1/service");
    await screen.findByText("Nothing to serve right now");
    await ui.click(screen.getByRole("button", { name: "Everyone's" }));
    await waitFor(() => expect(api.calls.some((c) => c.key === TASKS && c.url.includes("scope=all"))).toBe(true));
  });
});

describe("tables", () => {
  const rows = [
    { tableId: "t1", tableNumber: "1", section: null, waiterUserId: "u1", waiterName: "Asha", assignedAt: "2026-12-28T09:00:00Z" },
    { tableId: "t2", tableNumber: "2", section: "Patio", waiterUserId: null, waiterName: null, assignedAt: null },
    { tableId: "t3", tableNumber: "3", section: null, waiterUserId: "u2", waiterName: "Ravi", assignedAt: "2026-12-28T09:00:00Z" },
  ];

  it("shows mine, free and a colleague's tables, and lets a waiter take or give up a table", async () => {
    const api = mockApi({
      ...waiterRole, [TASKS]: { status: 200, body: [] }, [ASSIGNMENTS]: { status: 200, body: rows },
      [CLAIM]: { status: 200, body: rows[1] }, [RELEASE]: { status: 204 },
    });
    const ui = userEvent.setup();
    open("/h/h1/service");
    await ui.click(await screen.findByRole("tab", { name: "Tables" }));
    expect(await screen.findByText("You look after 1 table.")).toBeInTheDocument();
    expect(screen.getByText("Yours")).toBeInTheDocument();
    expect(screen.getByText("Ravi")).toBeInTheDocument();
    await ui.click(screen.getByRole("button", { name: "Take table" }));
    await waitFor(() => expect(api.count(CLAIM)).toBe(1));
    await ui.click(screen.getByRole("button", { name: "Give up" }));
    await waitFor(() => expect(api.count(RELEASE)).toBe(1));
  });
});

describe("tables to clear", () => {
  const clearable = { tableId: "t1", tableNumber: "1", section: null, sessionId: "s1", sessionStatus: "BILL_REQUESTED", openedAt: "2026-12-28T09:00:00Z", ordersInProgress: 0, readyToClear: true, blockedReason: null, waiterUserId: "u1", waiterName: "Asha", mine: true, unassigned: false };
  const blocked = { ...clearable, readyToClear: false, ordersInProgress: 1, blockedReason: "1 order in progress" };

  it("is hidden from a waiter who may not clear tables", async () => {
    mockApi({ ...waiterRole, [TASKS]: { status: 200, body: [] } });
    open("/h/h1/service");
    await screen.findByRole("tab", { name: "Tables" });
    expect(screen.queryByRole("tab", { name: "To clear" })).not.toBeInTheDocument();
  });

  it("clears a table only after confirming, without forcing", async () => {
    const api = mockApi({
      ...waiterWhoClears, [TASKS]: { status: 200, body: [] }, [TO_CLEAR]: { status: 200, body: [clearable] },
      [CLEAR]: { status: 200, body: {} },
    });
    const ui = userEvent.setup();
    open("/h/h1/service");
    await ui.click(await screen.findByRole("tab", { name: "To clear" }));
    await ui.click(await screen.findByRole("button", { name: "Clear table" }));
    expect(api.count(CLEAR)).toBe(0); // one tap is not enough
    await ui.click(screen.getByRole("button", { name: "Yes, clear" }));
    expect(await screen.findByText("Table 1 is free for the next guests.")).toBeInTheDocument();
    expect(api.calls.find((c) => c.key === CLEAR)?.url).toContain("force=false");
  });

  it("will not let a waiter clear a table with orders in progress", async () => {
    mockApi({ ...waiterWhoClears, [TASKS]: { status: 200, body: [] }, [TO_CLEAR]: { status: 200, body: [blocked] } });
    const ui = userEvent.setup();
    open("/h/h1/service");
    await ui.click(await screen.findByRole("tab", { name: "To clear" }));
    expect(await screen.findByText("1 order in progress")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Clear/ })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Bill" })).toHaveAttribute("href", "/h/h1/floor/s1");
  });

  it("lets a manager clear it anyway, with force", async () => {
    const api = mockApi({
      ...manager, [TASKS]: { status: 200, body: [] }, [TO_CLEAR]: { status: 200, body: [blocked] }, [CLEAR]: { status: 200, body: {} },
    });
    const ui = userEvent.setup();
    open("/h/h1/service");
    await ui.click(await screen.findByRole("tab", { name: "To clear" }));
    await ui.click(await screen.findByRole("button", { name: "Clear anyway" }));
    await ui.click(screen.getByRole("button", { name: "Yes, clear" }));
    await waitFor(() => expect(api.count(CLEAR)).toBe(1));
    expect(api.calls.find((c) => c.key === CLEAR)?.url).toContain("force=true");
  });
});

describe("how long an order has waited", () => {
  it("reads in minutes", () => {
    expect(waited(20)).toBe("Just ready");
    expect(waited(60)).toBe("1 min");
    expect(waited(755)).toBe("12 min");
  });
});
