import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { App } from "../App";
import { AuthProvider } from "../auth/AuthContext";
import { hotelA, mockApi, noSession, session, user } from "./mockApi";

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

const asha = { userId: "u1", name: "Asha", email: "asha@example.com", roles: ["OWNER"], joinedAt: "2026-11-01T10:00:00Z" };
const ravi = { userId: "u2", name: "Ravi", email: "ravi@example.com", roles: ["WAITER"], joinedAt: "2026-11-02T10:00:00Z" };
const meera = { userId: "u3", name: "Meera", email: "meera@example.com", roles: ["MANAGER"], joinedAt: "2026-11-03T10:00:00Z" };

function hotelRoutes(roles: string[], permissions: string[]) {
  return {
    "POST /api/v1/auth/refresh": { status: 200, body: session() },
    "GET /api/v1/hotels/h1": { status: 200, body: hotelA },
    "GET /api/v1/hotels/h1/me/permissions": { status: 200, body: { roles, permissions } },
  };
}

describe("staff page", () => {
  it("lists members and open invitations", async () => {
    mockApi({
      ...hotelRoutes(["OWNER"], ["MANAGE_STAFF"]),
      "GET /api/v1/hotels/h1/staff": { status: 200, body: [asha, ravi] },
      "GET /api/v1/hotels/h1/invitations": { status: 200, body: [{ id: "i1", email: "new@example.com", roles: ["KITCHEN"], status: "PENDING", expiresAt: "2026-12-20T10:00:00Z", createdAt: "2026-12-01T10:00:00Z" }] },
    });
    open("/h/h1/staff");
    expect(await screen.findByText("Ravi")).toBeInTheDocument();
    expect(screen.getByText("(you)")).toBeInTheDocument();
    expect(await screen.findByText("new@example.com")).toBeInTheDocument();
  });

  it("is closed to someone without the staff permission, and has no Staff tab", async () => {
    mockApi(hotelRoutes(["WAITER"], []));
    open("/h/h1/staff");
    expect(await screen.findByText(/do not have access to staff management/)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Staff" })).not.toBeInTheDocument();
  });

  it("invites by email with the chosen roles", async () => {
    const api = mockApi({
      ...hotelRoutes(["OWNER"], ["MANAGE_STAFF"]),
      "GET /api/v1/hotels/h1/staff": { status: 200, body: [asha] },
      "GET /api/v1/hotels/h1/invitations": { status: 200, body: [] },
      "POST /api/v1/hotels/h1/invitations": { status: 201, body: { id: "i2", email: "chef@example.com", roles: ["KITCHEN", "WAITER"], status: "PENDING", expiresAt: "2026-12-20T10:00:00Z", createdAt: "2026-12-03T10:00:00Z" } },
    });
    const ui = userEvent.setup();
    open("/h/h1/staff");
    await ui.type(await screen.findByLabelText("Email address"), "Chef@Example.com");
    expect(screen.getByRole("button", { name: "Send invitation" })).toBeDisabled(); // no role yet
    await ui.click(screen.getByLabelText(/Kitchen/));
    await ui.click(screen.getByLabelText(/Waiter/));
    await ui.click(screen.getByRole("button", { name: "Send invitation" }));

    expect(await screen.findByText(/Invitation sent to chef@example.com/)).toBeInTheDocument();
    expect(api.calls.find((c) => c.key === "POST /api/v1/hotels/h1/invitations")?.body).toEqual({ email: "Chef@Example.com", roles: ["KITCHEN", "WAITER"] });
  });

  it("a manager cannot offer the manager role", async () => {
    mockApi({
      ...hotelRoutes(["MANAGER"], ["MANAGE_STAFF"]),
      "GET /api/v1/hotels/h1/staff": { status: 200, body: [asha] },
      "GET /api/v1/hotels/h1/invitations": { status: 200, body: [] },
    });
    open("/h/h1/staff");
    await screen.findByLabelText("Email address");
    expect(screen.queryByLabelText(/Manager/)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Cashier/)).toBeInTheDocument();
  });

  it("shows the server's message when the invitation is refused", async () => {
    mockApi({
      ...hotelRoutes(["OWNER"], ["MANAGE_STAFF"]),
      "GET /api/v1/hotels/h1/staff": { status: 200, body: [asha] },
      "GET /api/v1/hotels/h1/invitations": { status: 200, body: [] },
      "POST /api/v1/hotels/h1/invitations": { status: 409, body: { code: "CONFLICT", detail: "This person is already a member of the hotel" } },
    });
    const ui = userEvent.setup();
    open("/h/h1/staff");
    await ui.type(await screen.findByLabelText("Email address"), "ravi@example.com");
    await ui.click(screen.getByLabelText(/Waiter/));
    await ui.click(screen.getByRole("button", { name: "Send invitation" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("already a member");
  });

  it("changes someone's roles", async () => {
    const api = mockApi({
      ...hotelRoutes(["OWNER"], ["MANAGE_STAFF"]),
      "GET /api/v1/hotels/h1/staff": { status: 200, body: [asha, ravi] },
      "GET /api/v1/hotels/h1/invitations": { status: 200, body: [] },
      "PATCH /api/v1/hotels/h1/staff/u2": { status: 200, body: { ...ravi, roles: ["WAITER", "CASHIER"] } },
    });
    const ui = userEvent.setup();
    open("/h/h1/staff");
    await screen.findByText("Ravi");
    await ui.click(screen.getByRole("button", { name: "Change roles" }));
    const row = screen.getByText("Ravi").closest("li")!;
    await ui.click(within(row).getByLabelText(/Cashier/));
    await ui.click(screen.getByRole("button", { name: "Save roles" }));
    await screen.findByRole("button", { name: "Change roles" });
    expect(api.calls.find((c) => c.key === "PATCH /api/v1/hotels/h1/staff/u2")?.body).toEqual({ roles: ["WAITER", "CASHIER"] });
  });

  it("removes someone only after confirming", async () => {
    const api = mockApi({
      ...hotelRoutes(["OWNER"], ["MANAGE_STAFF"]),
      "GET /api/v1/hotels/h1/staff": { status: 200, body: [asha, ravi] },
      "GET /api/v1/hotels/h1/invitations": { status: 200, body: [] },
      "DELETE /api/v1/hotels/h1/staff/u2": { status: 204 },
    });
    const ui = userEvent.setup();
    open("/h/h1/staff");
    await screen.findByText("Ravi");
    await ui.click(screen.getByRole("button", { name: "Remove" }));
    expect(api.count("DELETE /api/v1/hotels/h1/staff/u2")).toBe(0);
    await ui.click(screen.getByRole("button", { name: "Yes, remove" }));
    await screen.findByRole("button", { name: "Remove" });
    expect(api.count("DELETE /api/v1/hotels/h1/staff/u2")).toBe(1);
  });

  it("a manager cannot touch another manager, only the owner can", async () => {
    mockApi({
      ...hotelRoutes(["MANAGER"], ["MANAGE_STAFF"]),
      "GET /api/v1/hotels/h1/staff": { status: 200, body: [meera, ravi] },
      "GET /api/v1/hotels/h1/invitations": { status: 200, body: [] },
    });
    open("/h/h1/staff");
    const meeraRow = (await screen.findByText("Meera")).closest("li")!;
    expect(within(meeraRow).queryByRole("button")).not.toBeInTheDocument();
    const raviRow = screen.getByText("Ravi").closest("li")!;
    expect(within(raviRow).getByRole("button", { name: "Remove" })).toBeInTheDocument();
  });

  it("the last owner's refusal is shown plainly", async () => {
    mockApi({
      ...hotelRoutes(["OWNER"], ["MANAGE_STAFF"]),
      "GET /api/v1/hotels/h1/staff": { status: 200, body: [asha] },
      "GET /api/v1/hotels/h1/invitations": { status: 200, body: [] },
      "DELETE /api/v1/hotels/h1/staff/u1": { status: 409, body: { code: "CONFLICT", detail: "A hotel must keep at least one owner" } },
    });
    const ui = userEvent.setup();
    open("/h/h1/staff");
    await ui.click(await screen.findByRole("button", { name: "Leave" }));
    await ui.click(screen.getByRole("button", { name: "Yes, leave" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("at least one owner");
  });
});

describe("staff permission switches", () => {
  it("the owner flips a switch", async () => {
    const api = mockApi({
      ...hotelRoutes(["OWNER"], ["MANAGE_HOTEL"]),
      "GET /api/v1/hotels/h1/staff-permissions": { status: 200, body: { waitersMayClearTables: false, cashiersMayAdjustBills: false } },
      "PATCH /api/v1/hotels/h1/staff-permissions": { status: 200, body: { waitersMayClearTables: true, cashiersMayAdjustBills: false } },
    });
    const ui = userEvent.setup();
    open("/h/h1/settings/access");
    const sw = await screen.findByRole("switch", { name: "Waiters may clear tables" });
    await ui.click(sw);
    await screen.findByRole("switch", { name: "Waiters may clear tables", checked: true });
    expect(api.calls.find((c) => c.key === "PATCH /api/v1/hotels/h1/staff-permissions")?.body).toEqual({ waitersMayClearTables: true });
  });
});

describe("accept invitation", () => {
  const preview = (over = {}) => ({ hotelName: "Spice Garden", email: "ravi@example.com", roles: ["WAITER"], accountExists: false, expiresAt: "2026-12-20T10:00:00Z", ...over });

  it("a link with no token says so", async () => {
    mockApi({ "POST /api/v1/auth/refresh": noSession });
    open("/accept-invitation");
    expect(await screen.findByText(/link is incomplete/)).toBeInTheDocument();
  });

  it("an expired or used link says so", async () => {
    mockApi({ "POST /api/v1/auth/refresh": noSession, "POST /api/v1/invitations/preview": { status: 404, body: { code: "NOT_FOUND", detail: "Invitation not found" } } });
    open("/accept-invitation?token=old");
    expect(await screen.findByText(/no longer valid/)).toBeInTheDocument();
  });

  it("a new person creates an account and is sent to sign in", async () => {
    const api = mockApi({
      "POST /api/v1/auth/refresh": noSession,
      "POST /api/v1/invitations/preview": { status: 200, body: preview() },
      "POST /api/v1/invitations/accept-new": { status: 201, body: { hotelId: "h1", hotelName: "Spice Garden", roles: ["WAITER"] } },
    });
    const ui = userEvent.setup();
    open("/accept-invitation?token=abc");
    expect(await screen.findByRole("heading", { name: "Join Spice Garden" })).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveValue("ravi@example.com");
    await ui.type(screen.getByLabelText("Your name"), "Ravi");
    await ui.type(screen.getByLabelText("Choose a password"), "short");
    expect(screen.getByRole("button", { name: "Create account and join" })).toBeDisabled();
    await ui.type(screen.getByLabelText("Choose a password"), "-long-enough");
    await ui.click(screen.getByRole("button", { name: "Create account and join" }));

    expect(await screen.findByText(/Your account is ready and you have joined Spice Garden/)).toBeInTheDocument();
    expect(api.calls.find((c) => c.key === "POST /api/v1/invitations/accept-new")?.body).toEqual({ token: "abc", name: "Ravi", password: "short-long-enough" });
  });

  it("someone with an account is asked to sign in, then returns to the invitation", async () => {
    mockApi({
      "POST /api/v1/auth/refresh": noSession,
      "POST /api/v1/invitations/preview": { status: 200, body: preview({ accountExists: true }) },
    });
    const ui = userEvent.setup();
    open("/accept-invitation?token=abc");
    await ui.click(await screen.findByRole("link", { name: "Sign in" }));
    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
  });

  it("a signed-in person with the invited email accepts and lands in the hotel", async () => {
    const api = mockApi({
      "POST /api/v1/auth/refresh": { status: 200, body: session({ ...user, email: "ravi@example.com" }) },
      "POST /api/v1/invitations/preview": { status: 200, body: preview({ accountExists: true }) },
      "POST /api/v1/invitations/accept": { status: 200, body: { hotelId: "h1", hotelName: "Spice Garden", roles: ["WAITER"] } },
      "GET /api/v1/hotels/h1": { status: 200, body: hotelA },
      "GET /api/v1/hotels/h1/me/permissions": { status: 200, body: { roles: ["WAITER"], permissions: [] } },
    });
    const ui = userEvent.setup();
    open("/accept-invitation?token=abc");
    await ui.click(await screen.findByRole("button", { name: "Accept invitation" }));
    expect(await screen.findByRole("heading", { name: "Spice Garden", level: 2 })).toBeInTheDocument();
    expect(api.calls.find((c) => c.key === "POST /api/v1/invitations/accept")?.body).toEqual({ token: "abc" });
  });

  it("signed in as someone else is explained, not attempted", async () => {
    const api = mockApi({
      "POST /api/v1/auth/refresh": { status: 200, body: session() },
      "POST /api/v1/invitations/preview": { status: 200, body: preview({ accountExists: true }) },
    });
    open("/accept-invitation?token=abc");
    expect(await screen.findByText(/sent to ravi@example.com, but you are signed in as asha@example.com/)).toBeInTheDocument();
    expect(api.count("POST /api/v1/invitations/accept")).toBe(0);
  });
});
