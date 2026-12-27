import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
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

const t1 = { id: "t1", number: "1", capacity: 4, section: null, active: true, createdAt: "2026-11-01T10:00:00Z" };
const t2 = { id: "t2", number: "2", capacity: 2, section: "Patio", active: true, createdAt: "2026-11-01T10:00:00Z" };
const t3 = { id: "t3", number: "3", capacity: 6, section: null, active: false, createdAt: "2026-11-01T10:00:00Z" };

const base = (permissions = ["MANAGE_TABLES"]) => ({
  "POST /api/v1/auth/refresh": { status: 200, body: session() },
  "GET /api/v1/hotels/h1": { status: 200, body: hotelA },
  "GET /api/v1/hotels/h1/me/permissions": { status: 200, body: { roles: ["MANAGER"], permissions } },
});
const list = (tables = [t1, t2, t3]) => ({ "GET /api/v1/hotels/h1/tables": { status: 200, body: tables } });

describe("tables list", () => {
  it("groups tables by section and keeps deactivated ones apart", async () => {
    mockApi({ ...base(), ...list() });
    open("/h/h1/tables");
    expect(await screen.findByText("Table 1")).toBeInTheDocument();
    expect(screen.getByText("Patio")).toBeInTheDocument();
    const deactivated = screen.getByRole("heading", { name: "Deactivated tables" }).closest("div")!.parentElement!;
    expect(within(deactivated).getByText("Table 3")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Print QR codes" })).toBeInTheDocument();
  });

  it("asks for inactive tables too", async () => {
    mockApi({ ...base(), ...list([]) });
    open("/h/h1/tables");
    await screen.findByText(/No tables yet/);
    const urls = vi.mocked(fetch).mock.calls.map((c) => String(c[0]));
    expect(urls).toContain("/api/v1/hotels/h1/tables?includeInactive=true");
  });

  it("is closed without the table permission and shows no tab", async () => {
    mockApi(base([]));
    open("/h/h1/tables");
    expect(await screen.findByText(/do not have access to table management/)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Tables" })).not.toBeInTheDocument();
  });

  it("adds a table and reloads the list", async () => {
    let created = false;
    const api = mockApi({
      ...base(),
      "GET /api/v1/hotels/h1/tables": () => ({ status: 200, body: created ? [t1, t2] : [t1] }),
      "POST /api/v1/hotels/h1/tables": () => { created = true; return { status: 201, body: t2 }; },
    });
    const ui = userEvent.setup();
    open("/h/h1/tables");
    await screen.findByText("Table 1");
    await ui.type(screen.getByLabelText("Table number"), "2");
    await ui.clear(screen.getByLabelText("Seats"));
    await ui.type(screen.getByLabelText("Seats"), "2");
    await ui.type(screen.getByLabelText("Section (optional)"), "Patio");
    await ui.click(screen.getByRole("button", { name: "Add table" }));
    expect(await screen.findByText("Table 2")).toBeInTheDocument();
    expect(api.calls.find((c) => c.key === "POST /api/v1/hotels/h1/tables")?.body).toEqual({ number: "2", capacity: 2, section: "Patio" });
  });

  it("shows a duplicate number refusal", async () => {
    mockApi({
      ...base(), ...list([t1]),
      "POST /api/v1/hotels/h1/tables": { status: 409, body: { code: "CONFLICT", detail: "A table with this number already exists" } },
    });
    const ui = userEvent.setup();
    open("/h/h1/tables");
    await ui.type(await screen.findByLabelText("Table number"), "1");
    await ui.click(screen.getByRole("button", { name: "Add table" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("already exists");
  });

  it("edits a table", async () => {
    const api = mockApi({
      ...base(), ...list([t1]),
      "PATCH /api/v1/hotels/h1/tables/t1": { status: 200, body: { ...t1, capacity: 8 } },
    });
    const ui = userEvent.setup();
    open("/h/h1/tables");
    await ui.click(await screen.findByRole("button", { name: "Edit" }));
    const seats = screen.getAllByLabelText("Seats")[0]!;
    await ui.clear(seats);
    await ui.type(seats, "8");
    await ui.click(screen.getByRole("button", { name: "Save changes" }));
    await screen.findByRole("button", { name: "Edit" });
    expect(api.calls.find((c) => c.key === "PATCH /api/v1/hotels/h1/tables/t1")?.body).toEqual({ number: "1", capacity: 8, section: "" });
  });

  it("deactivates only after confirming, and says why it was refused", async () => {
    mockApi({
      ...base(), ...list([t1]),
      "DELETE /api/v1/hotels/h1/tables/t1": { status: 409, body: { code: "CONFLICT", detail: "This table has an open session. Close it before deactivating the table" } },
    });
    const ui = userEvent.setup();
    open("/h/h1/tables");
    await ui.click(await screen.findByRole("button", { name: "Deactivate" }));
    await ui.click(screen.getByRole("button", { name: "Yes, deactivate" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("open session");
  });

  it("reactivates a deactivated table", async () => {
    const api = mockApi({
      ...base(), ...list([t3]),
      "PATCH /api/v1/hotels/h1/tables/t3": { status: 200, body: { ...t3, active: true } },
    });
    const ui = userEvent.setup();
    open("/h/h1/tables");
    await ui.click(await screen.findByRole("button", { name: "Reactivate" }));
    await screen.findByRole("button", { name: "Reactivate" });
    expect(api.calls.find((c) => c.key === "PATCH /api/v1/hotels/h1/tables/t3")?.body).toEqual({ active: true });
  });
});

describe("table QR", () => {
  const tableRoutes = (qr: object) => ({
    ...base(),
    "GET /api/v1/hotels/h1/tables/t1": { status: 200, body: t1 },
    "GET /api/v1/hotels/h1/tables/t1/qr": { status: 200, body: qr },
  });
  const issued = { credentialId: "c1", tableId: "t1", token: "tok", scanUrl: "http://localhost:5174/t/tok", qrImage: "data:image/png;base64,AAAA", issuedAt: "2026-12-04T10:00:00Z" };

  it("creates the first code and offers it for download", async () => {
    mockApi({ ...tableRoutes({ active: false, credentialId: null, issuedAt: null }), "POST /api/v1/hotels/h1/tables/t1/qr": { status: 201, body: issued } });
    const ui = userEvent.setup();
    open("/h/h1/tables/t1");
    expect(await screen.findByText("This table has no working QR code.")).toBeInTheDocument();
    await ui.click(screen.getByRole("button", { name: "Create QR code" }));
    expect(await screen.findByAltText("QR code for table 1")).toHaveAttribute("src", issued.qrImage);
    expect(screen.getByRole("link", { name: "Download image" })).toHaveAttribute("download", "table-1-qr.png");
    expect(screen.getByText("http://localhost:5174/t/tok")).toBeInTheDocument();
  });

  it("warns before replacing an active code and does nothing if cancelled", async () => {
    const api = mockApi({ ...tableRoutes({ active: true, credentialId: "c0", issuedAt: "2026-11-20T10:00:00Z" }), "POST /api/v1/hotels/h1/tables/t1/qr": { status: 201, body: issued } });
    const ui = userEvent.setup();
    open("/h/h1/tables/t1");
    await ui.click(await screen.findByRole("button", { name: "Create a new QR code" }));
    expect(screen.getByText(/current QR code stops working at once/)).toBeInTheDocument();
    await ui.click(screen.getByRole("button", { name: "Cancel" }));
    expect(api.count("POST /api/v1/hotels/h1/tables/t1/qr")).toBe(0);
    await ui.click(screen.getByRole("button", { name: "Create a new QR code" }));
    await ui.click(screen.getByRole("button", { name: "Yes, create a new one" }));
    expect(await screen.findByAltText("QR code for table 1")).toBeInTheDocument();
    expect(api.count("POST /api/v1/hotels/h1/tables/t1/qr")).toBe(1);
  });

  it("turns the code off after confirming", async () => {
    const api = mockApi({ ...tableRoutes({ active: true, credentialId: "c0", issuedAt: "2026-11-20T10:00:00Z" }), "DELETE /api/v1/hotels/h1/tables/t1/qr": { status: 204 } });
    const ui = userEvent.setup();
    open("/h/h1/tables/t1");
    await ui.click(await screen.findByRole("button", { name: "Turn off QR code" }));
    await ui.click(screen.getByRole("button", { name: "Yes, turn off" }));
    expect(await screen.findByText("This table has no working QR code.")).toBeInTheDocument();
    expect(api.count("DELETE /api/v1/hotels/h1/tables/t1/qr")).toBe(1);
  });

  it("an unknown table says so", async () => {
    mockApi({
      ...base(),
      "GET /api/v1/hotels/h1/tables/zz": { status: 404, body: { code: "NOT_FOUND", detail: "Table not found" } },
      "GET /api/v1/hotels/h1/tables/zz/qr": { status: 404, body: { code: "NOT_FOUND", detail: "Table not found" } },
    });
    open("/h/h1/tables/zz");
    expect(await screen.findByText("We could not find that table.")).toBeInTheDocument();
  });
});

describe("QR sheet", () => {
  it("warns, then asks for exactly the selected tables and shows the page", async () => {
    const api = mockApi({
      ...base(), ...list([t1, t2, t3]),
      "POST /api/v1/hotels/h1/qr-sheet": { status: 200, body: undefined },
    });
    // The sheet answers with HTML, not JSON.
    const realFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input).endsWith("/qr-sheet")) {
        await realFetch(input, init);
        return new Response("<html><body><h1>Cards</h1></body></html>", { status: 200, headers: { "Content-Type": "text/html" } });
      }
      return realFetch(input, init);
    }) as typeof fetch;

    const ui = userEvent.setup();
    open("/h/h1/tables/qr-sheet");
    await screen.findByText("2 of 2 selected");
    await ui.click(screen.getByLabelText(/Table 2/)); // untick
    await ui.click(screen.getByRole("button", { name: "Create sheet" }));
    expect(screen.getByText(/new QR code for each of the 1 selected tables/)).toBeInTheDocument();
    await ui.click(screen.getByRole("button", { name: "Yes, create the sheet" }));
    expect(await screen.findByTitle("QR code sheet")).toHaveAttribute("srcdoc", expect.stringContaining("Cards"));
    expect(api.calls.find((c) => c.key === "POST /api/v1/hotels/h1/qr-sheet")?.body).toEqual({ tableIds: ["t1"] });
  });

  it("cannot create a sheet with nothing selected", async () => {
    mockApi({ ...base(), ...list([t1]) });
    const ui = userEvent.setup();
    open("/h/h1/tables/qr-sheet");
    await ui.click(await screen.findByRole("button", { name: "Select none" }));
    expect(screen.getByRole("button", { name: "Create sheet" })).toBeDisabled();
  });
});
