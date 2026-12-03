import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { App } from "../App";
import { AuthProvider } from "../auth/AuthContext";
import { hotelA, hotelB, mockApi, noSession, session, user } from "./mockApi";

const twoHotels = { "GET /api/v1/hotels": { status: 200, body: [{ hotel: hotelA, roles: ["OWNER"] }, { hotel: hotelB, roles: ["WAITER"] }] } };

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

describe("signed out", () => {
  it("sends a visitor from a private page to the login screen", async () => {
    mockApi({ "POST /api/v1/auth/refresh": noSession });
    open("/");
    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
  });

  it("signs in, remembers the page they wanted and shows their name", async () => {
    const api = mockApi({
      ...twoHotels,
      "POST /api/v1/auth/refresh": noSession,
      "POST /api/v1/auth/login": { status: 200, body: session() },
    });
    const ui = userEvent.setup();
    open("/");

    await ui.type(await screen.findByLabelText("Email"), "asha@example.com");
    await ui.type(screen.getByLabelText("Password"), "correct-horse-battery");
    await ui.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("heading", { name: "Your hotels" })).toBeInTheDocument();
    expect(api.calls.find((c) => c.key === "POST /api/v1/auth/login")?.body).toEqual({
      email: "asha@example.com",
      password: "correct-horse-battery",
    });
  });

  it("says plainly when the email or password is wrong and keeps the form", async () => {
    mockApi({
      "POST /api/v1/auth/refresh": noSession,
      "POST /api/v1/auth/login": { status: 401, body: { code: "UNAUTHENTICATED", detail: "Invalid email or password" } },
    });
    const ui = userEvent.setup();
    open("/login");

    await ui.type(await screen.findByLabelText("Email"), "asha@example.com");
    await ui.type(screen.getByLabelText("Password"), "wrong-password-1");
    await ui.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password");
    expect(screen.getByLabelText("Email")).toHaveValue("asha@example.com");
    expect(screen.getByRole("button", { name: "Sign in" })).toBeEnabled();
  });

  it("explains rate limiting", async () => {
    mockApi({
      "POST /api/v1/auth/refresh": noSession,
      "POST /api/v1/auth/login": { status: 429, body: { code: "RATE_LIMITED", detail: "x" } },
    });
    const ui = userEvent.setup();
    open("/login");

    await ui.type(await screen.findByLabelText("Email"), "a@b.co");
    await ui.type(screen.getByLabelText("Password"), "whatever-123");
    await ui.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Too many attempts");
  });

  it("the password can be shown and hidden", async () => {
    mockApi({ "POST /api/v1/auth/refresh": noSession });
    const ui = userEvent.setup();
    open("/login");

    const field = await screen.findByLabelText("Password");
    expect(field).toHaveAttribute("type", "password");
    await ui.click(screen.getByRole("button", { name: "Show password" }));
    expect(field).toHaveAttribute("type", "text");
  });

  it("registers and then offers to resend the link", async () => {
    const api = mockApi({
      "POST /api/v1/auth/refresh": noSession,
      "POST /api/v1/auth/register": { status: 201, body: user },
      "POST /api/v1/auth/resend-verification": { status: 202 },
    });
    const ui = userEvent.setup();
    open("/register");

    await ui.type(await screen.findByLabelText("Your name"), "Asha");
    await ui.type(screen.getByLabelText("Email"), "asha@example.com");
    await ui.type(screen.getByLabelText("Password"), "correct-horse-battery");
    await ui.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("heading", { name: "Check your email" })).toBeInTheDocument();
    await ui.click(screen.getByRole("button", { name: "Send the link again" }));
    expect(await screen.findByText(/new link is on its way/)).toBeInTheDocument();
    expect(api.count("POST /api/v1/auth/resend-verification")).toBe(1);
  });

  it("refuses a short password before calling the server, and shows an existing-email conflict", async () => {
    const api = mockApi({
      "POST /api/v1/auth/refresh": noSession,
      "POST /api/v1/auth/register": { status: 409, body: { code: "CONFLICT", detail: "An account with this email already exists" } },
    });
    const ui = userEvent.setup();
    open("/register");

    await ui.type(await screen.findByLabelText("Your name"), "Asha");
    await ui.type(screen.getByLabelText("Email"), "asha@example.com");
    await ui.type(screen.getByLabelText("Password"), "short");
    await ui.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByText("Use at least 10 characters.")).toBeInTheDocument();
    expect(api.count("POST /api/v1/auth/register")).toBe(0);

    await ui.clear(screen.getByLabelText("Password"));
    await ui.type(screen.getByLabelText("Password"), "long-enough-password");
    await ui.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("already exists");
  });

  it("forgot password gives the same answer whether or not the account exists", async () => {
    mockApi({ "POST /api/v1/auth/refresh": noSession, "POST /api/v1/auth/forgot-password": { status: 202 } });
    const ui = userEvent.setup();
    open("/forgot-password");

    await ui.type(await screen.findByLabelText("Email"), "nobody@example.com");
    await ui.click(screen.getByRole("button", { name: "Send the link" }));

    expect(await screen.findByText(/If an account exists for nobody@example.com/)).toBeInTheDocument();
  });
});

describe("email links", () => {
  it("verifies the email exactly once, even though React runs effects twice in development", async () => {
    const api = mockApi({
      "POST /api/v1/auth/refresh": noSession,
      "POST /api/v1/auth/verify-email": { status: 204 },
    });
    open("/verify-email?token=abc123");

    expect(await screen.findByText(/Your email is confirmed/)).toBeInTheDocument();
    expect(api.count("POST /api/v1/auth/verify-email")).toBe(1);
    expect(api.calls.find((c) => c.key === "POST /api/v1/auth/verify-email")?.body).toEqual({ token: "abc123" });
  });

  it("shows the backend's message for a used or expired link", async () => {
    mockApi({
      "POST /api/v1/auth/refresh": noSession,
      "POST /api/v1/auth/verify-email": { status: 400, body: { code: "VALIDATION_FAILED", detail: "Invalid or expired verification link" } },
    });
    open("/verify-email?token=old");

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid or expired verification link");
  });

  it("a verify link with no token says so without calling the server", async () => {
    const api = mockApi({ "POST /api/v1/auth/refresh": noSession });
    open("/verify-email");

    expect(await screen.findByRole("alert")).toHaveTextContent("incomplete");
    expect(api.count("POST /api/v1/auth/verify-email")).toBe(0);
  });

  it("resets the password, then lands on login with a confirmation", async () => {
    const api = mockApi({
      "POST /api/v1/auth/refresh": noSession,
      "POST /api/v1/auth/reset-password": { status: 204 },
    });
    const ui = userEvent.setup();
    open("/reset-password?token=t0k");

    await ui.type(await screen.findByLabelText("New Password"), "brand-new-password");
    await ui.type(screen.getByLabelText("Type it again"), "brand-new-password");
    await ui.click(screen.getByRole("button", { name: "Save new password" }));

    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Your password was changed");
    expect(api.calls.find((c) => c.key === "POST /api/v1/auth/reset-password")?.body).toEqual({
      token: "t0k",
      newPassword: "brand-new-password",
    });
  });

  it("does not send mismatched passwords", async () => {
    const api = mockApi({ "POST /api/v1/auth/refresh": noSession });
    const ui = userEvent.setup();
    open("/reset-password?token=t0k");

    await ui.type(await screen.findByLabelText("New Password"), "brand-new-password");
    await ui.type(screen.getByLabelText("Type it again"), "different-password");
    await ui.click(screen.getByRole("button", { name: "Save new password" }));

    expect(await screen.findByText("The two passwords do not match.")).toBeInTheDocument();
    expect(api.count("POST /api/v1/auth/reset-password")).toBe(0);
  });

  it("an expired reset link offers to send a new one", async () => {
    mockApi({
      "POST /api/v1/auth/refresh": noSession,
      "POST /api/v1/auth/reset-password": { status: 400, body: { code: "VALIDATION_FAILED", detail: "Invalid or expired reset link" } },
    });
    const ui = userEvent.setup();
    open("/reset-password?token=old");

    await ui.type(await screen.findByLabelText("New Password"), "brand-new-password");
    await ui.type(screen.getByLabelText("Type it again"), "brand-new-password");
    await ui.click(screen.getByRole("button", { name: "Save new password" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Invalid or expired reset link");
    expect(screen.getByRole("link", { name: "Send me a new link" })).toBeInTheDocument();
  });
});

describe("signed in", () => {
  it("a page reload restores the session from the refresh cookie", async () => {
    const api = mockApi({ ...twoHotels, "POST /api/v1/auth/refresh": { status: 200, body: session() } });
    open("/");

    expect(await screen.findByRole("heading", { name: "Your hotels" })).toBeInTheDocument();
    expect(api.count("POST /api/v1/auth/refresh")).toBe(1); // once, despite StrictMode
  });

  it("a signed-in user is moved away from the login screen", async () => {
    mockApi({ ...twoHotels, "POST /api/v1/auth/refresh": { status: 200, body: session() } });
    open("/login");

    expect(await screen.findByRole("heading", { name: "Your hotels" })).toBeInTheDocument();
  });

  it("an unverified account sees a reminder and can resend", async () => {
    mockApi({
      ...twoHotels,
      "POST /api/v1/auth/refresh": { status: 200, body: session({ ...user, emailVerified: false }) },
      "POST /api/v1/auth/resend-verification": { status: 202 },
    });
    const ui = userEvent.setup();
    open("/");

    expect(await screen.findByText(/Please confirm your email address/)).toBeInTheDocument();
    await ui.click(screen.getByRole("button", { name: "Send the link again" }));
    expect(await screen.findByText(/new link is on its way/)).toBeInTheDocument();
  });

  it("a verified account sees no reminder", async () => {
    mockApi({ ...twoHotels, "POST /api/v1/auth/refresh": { status: 200, body: session() } });
    open("/");

    await screen.findByRole("heading", { name: "Your hotels" });
    expect(screen.queryByText(/Please confirm your email address/)).not.toBeInTheDocument();
  });

  it("signing out tells the server, clears the session and returns to login", async () => {
    const api = mockApi({
      ...twoHotels,
      "POST /api/v1/auth/refresh": { status: 200, body: session() },
      "POST /api/v1/auth/logout": { status: 204 },
    });
    const ui = userEvent.setup();
    open("/");

    await ui.click(await screen.findByRole("button", { name: "Sign out" }));

    expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    expect(api.count("POST /api/v1/auth/logout")).toBe(1);
  });

  it("signing out still works on this device when the server cannot be reached", async () => {
    mockApi({
      "POST /api/v1/auth/refresh": { status: 200, body: session() },
      "POST /api/v1/auth/logout": { status: 500, body: {} },
    });
    const ui = userEvent.setup();
    open("/");

    await ui.click(await screen.findByRole("button", { name: "Sign out" }));

    await waitFor(() => expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument());
  });
});
