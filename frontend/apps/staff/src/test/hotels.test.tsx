import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { App } from "../App";
import { AuthProvider } from "../auth/AuthContext";
import { hotelA, hotelB, mockApi, session, user } from "./mockApi";

const signedIn = (u = user) => ({ "POST /api/v1/auth/refresh": { status: 200, body: session(u) } });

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

const hotelRoutes = (roles: string[], hotel = hotelA) => ({
  [`GET /api/v1/hotels/${hotel.id}`]: { status: 200, body: hotel },
  [`GET /api/v1/hotels/${hotel.id}/me/permissions`]: { status: 200, body: { roles, permissions: [] } },
});

describe("hotel list", () => {
  it("goes straight into the only hotel", async () => {
    mockApi({ ...signedIn(), "GET /api/v1/hotels": { status: 200, body: [{ hotel: hotelA, roles: ["OWNER"] }] }, ...hotelRoutes(["OWNER"]) });
    open("/");
    expect(await screen.findByRole("heading", { name: "Spice Garden", level: 2 })).toBeInTheDocument();
  });

  it("offers to create a hotel when there is none", async () => {
    mockApi({ ...signedIn(), "GET /api/v1/hotels": { status: 200, body: [] } });
    open("/");
    expect(await screen.findByRole("heading", { name: "Set up your hotel" })).toBeInTheDocument();
  });

  it("lists several hotels with the person's role in each", async () => {
    mockApi({ ...signedIn(), "GET /api/v1/hotels": { status: 200, body: [{ hotel: hotelA, roles: ["OWNER", "MANAGER"] }, { hotel: hotelB, roles: ["WAITER"] }] } });
    open("/");
    expect(await screen.findByText("Owner, Manager")).toBeInTheDocument();
    expect(screen.getByText("Waiter")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Cafe Blue/ })).toHaveAttribute("href", "/h/h2");
  });

  it("shows an error with a retry when the list cannot be loaded", async () => {
    mockApi({ ...signedIn(), "GET /api/v1/hotels": { status: 500, body: { code: "INTERNAL_ERROR", detail: "boom" } } });
    open("/");
    expect(await screen.findByRole("alert")).toHaveTextContent("Something went wrong on our side");
  });
});

describe("create hotel", () => {
  it("creates the hotel and opens it", async () => {
    const api = mockApi({
      ...signedIn(),
      "POST /api/v1/hotels": { status: 201, body: hotelA },
      ...hotelRoutes(["OWNER"]),
    });
    const ui = userEvent.setup();
    open("/hotels/new");
    await ui.type(await screen.findByLabelText("Hotel name"), "Spice Garden");
    await ui.type(screen.getByLabelText("Address"), "12 MG Road");
    await ui.click(screen.getByRole("button", { name: "Create hotel" }));

    expect(await screen.findByRole("heading", { name: "Spice Garden", level: 2 })).toBeInTheDocument();
    expect(api.calls.find((c) => c.key === "POST /api/v1/hotels")?.body).toEqual({ name: "Spice Garden", timezone: "Asia/Kolkata", address: "12 MG Road" });
  });

  it("explains an unverified email and lets them resend the link", async () => {
    mockApi({
      ...signedIn({ ...user, emailVerified: false }),
      "POST /api/v1/hotels": { status: 403, body: { code: "FORBIDDEN", detail: "Verify your email address before creating a hotel" } },
      "POST /api/v1/auth/resend-verification": { status: 202 },
    });
    const ui = userEvent.setup();
    open("/hotels/new");
    await ui.type(await screen.findByLabelText("Hotel name"), "Spice Garden");
    await ui.click(screen.getByRole("button", { name: "Create hotel" }));

    expect(await screen.findByText(/confirm your email address first/)).toBeInTheDocument();
    await ui.click(screen.getByRole("button", { name: "Send the link again" }));
    expect(await screen.findByText(/new link is on its way/)).toBeInTheDocument();
  });

  it("shows the server's field message under the field", async () => {
    mockApi({
      ...signedIn(),
      "POST /api/v1/hotels": { status: 400, body: { code: "VALIDATION_FAILED", detail: "Invalid", errors: [{ field: "name", message: "must not be blank" }] } },
    });
    const ui = userEvent.setup();
    open("/hotels/new");
    await ui.type(await screen.findByLabelText("Hotel name"), "x");
    await ui.click(screen.getByRole("button", { name: "Create hotel" }));
    expect(await screen.findByText("must not be blank")).toBeInTheDocument();
  });
});

describe("one hotel", () => {
  it("the owner sees Settings and can rename the hotel", async () => {
    const api = mockApi({
      ...signedIn(),
      ...hotelRoutes(["OWNER"]),
      "PATCH /api/v1/hotels/h1": { status: 200, body: { ...hotelA, name: "Spice Garden 2" } },
    });
    const ui = userEvent.setup();
    open("/h/h1/settings");

    const name = await screen.findByLabelText("Hotel name");
    await ui.clear(name);
    await ui.type(name, "Spice Garden 2");
    await ui.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Saved.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Spice Garden 2", level: 1 })).toBeInTheDocument();
    expect(api.calls.find((c) => c.key === "PATCH /api/v1/hotels/h1")?.body).toEqual({ name: "Spice Garden 2", address: "12 MG Road", timezone: "Asia/Kolkata" });
  });

  it("a waiter has no Settings tab and is told so if they type the address", async () => {
    mockApi({ ...signedIn(), ...hotelRoutes(["WAITER"]) });
    open("/h/h1/settings");
    expect(await screen.findByText(/Only the owner can change/)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Settings" })).not.toBeInTheDocument();
  });

  it("a hotel the person cannot see says so and links back", async () => {
    mockApi({
      ...signedIn(),
      "GET /api/v1/hotels/zzz": { status: 404, body: { code: "NOT_FOUND", detail: "Hotel not found" } },
      "GET /api/v1/hotels/zzz/me/permissions": { status: 404, body: { code: "NOT_FOUND", detail: "Hotel not found" } },
    });
    open("/h/zzz");
    expect(await screen.findByText(/could not find that hotel/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Your hotels" })).toBeInTheDocument();
  });

  it("warns when the hotel is suspended", async () => {
    mockApi({ ...signedIn(), ...hotelRoutes(["OWNER"], { ...hotelA, status: "SUSPENDED" }) });
    open("/h/h1");
    expect(await screen.findByText(/This hotel is suspended/)).toBeInTheDocument();
  });
});
