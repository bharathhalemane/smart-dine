import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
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

const cat = (id: string, name: string, sortOrder: number, active = true) => ({ id, name, description: null, sortOrder, active, createdAt: "2026-11-01T10:00:00Z" });
const item = (id: string, categoryId: string, name: string, over = {}) => ({
  id, categoryId, name, description: null, priceMinor: 12500, currency: "INR", diet: "VEG", sortOrder: 0,
  active: true, available: true, createdAt: "2026-11-01T10:00:00Z", variants: [], addOnGroups: [], imageUrl: null, ...over,
});

const starters = cat("c1", "Starters", 0);
const mains = cat("c2", "Mains", 1);
const old = cat("c3", "Old specials", 2, false);
const tikka = item("i1", "c1", "Paneer Tikka");
const wings = item("i2", "c1", "Chicken Wings", { diet: "NON_VEG", priceMinor: 22550, available: false });
const dal = item("i3", "c2", "Dal Makhani", { active: false });

const base = (roles: string[], permissions: string[]) => ({
  "POST /api/v1/auth/refresh": { status: 200, body: session() },
  "GET /api/v1/hotels/h1": { status: 200, body: hotelA },
  "GET /api/v1/hotels/h1/me/permissions": { status: 200, body: { roles, permissions } },
});
const manager = base(["MANAGER"], ["MANAGE_MENU", "TOGGLE_AVAILABILITY"]);
const data = (categories = [starters, mains, old], items = [tikka, wings, dal]) => ({
  "GET /api/v1/hotels/h1/menu/categories": { status: 200, body: categories },
  "GET /api/v1/hotels/h1/menu/items": { status: 200, body: items },
});

describe("menu overview", () => {
  it("shows categories in order with prices, food marks and states", async () => {
    mockApi({ ...manager, ...data() });
    open("/h/h1/menu");
    expect(await screen.findByText("Paneer Tikka")).toBeInTheDocument();
    expect(screen.getAllByRole("img", { name: "Vegetarian" }).length).toBeGreaterThan(0);
    expect(screen.getByRole("img", { name: "Non-vegetarian" })).toBeInTheDocument();
    expect(screen.getByText("₹225.50")).toBeInTheDocument();
    expect(screen.getByText("Sold out")).toBeInTheDocument();
    expect(screen.getAllByText("Hidden")).toHaveLength(2); // the hidden item and the hidden category
    expect(screen.getByRole("heading", { name: "Hidden categories" })).toBeInTheDocument();
  });

  it("is closed without the menu permission", async () => {
    mockApi(base(["WAITER"], ["TOGGLE_AVAILABILITY"]));
    open("/h/h1/menu");
    expect(await screen.findByText(/do not have access to menu management/)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Menu" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Availability" })).toBeInTheDocument();
  });

  it("says what to do when the menu is empty", async () => {
    mockApi({ ...manager, ...data([], []) });
    open("/h/h1/menu");
    expect(await screen.findByText(/Your menu is empty/)).toBeInTheDocument();
  });

  it("adds a category", async () => {
    const api = mockApi({ ...manager, ...data([starters], []), "POST /api/v1/hotels/h1/menu/categories": { status: 201, body: mains } });
    const ui = userEvent.setup();
    open("/h/h1/menu");
    await ui.click(await screen.findByRole("button", { name: "New category" }));
    await ui.type(screen.getByLabelText("Category name"), "Mains");
    await ui.click(screen.getByRole("button", { name: "Add category" }));
    await screen.findByRole("heading", { name: "Starters" });
    expect(api.calls.find((c) => c.key === "POST /api/v1/hotels/h1/menu/categories")?.body).toEqual({ name: "Mains" });
  });

  it("shows a duplicate category name refusal", async () => {
    mockApi({ ...manager, ...data([starters], []), "POST /api/v1/hotels/h1/menu/categories": { status: 409, body: { code: "CONFLICT", detail: "A category with this name already exists" } } });
    const ui = userEvent.setup();
    open("/h/h1/menu");
    await ui.click(await screen.findByRole("button", { name: "New category" }));
    await ui.type(screen.getByLabelText("Category name"), "Starters");
    await ui.click(screen.getByRole("button", { name: "Add category" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("already exists");
  });

  it("moves a category down by sending every category, hidden ones included", async () => {
    const api = mockApi({ ...manager, ...data(), "PUT /api/v1/hotels/h1/menu/categories/order": { status: 200, body: [mains, starters, old] } });
    const ui = userEvent.setup();
    open("/h/h1/menu");
    await ui.click(await screen.findByRole("button", { name: "Move Starters down" }));
    await screen.findByRole("heading", { name: "Starters" });
    expect(api.calls.find((c) => c.key === "PUT /api/v1/hotels/h1/menu/categories/order")?.body).toEqual({ categoryIds: ["c2", "c1", "c3"] });
    expect(screen.getByRole("button", { name: "Move Starters up" })).toBeInTheDocument();
  });

  it("cannot move the first category up or the last down", async () => {
    mockApi({ ...manager, ...data() });
    open("/h/h1/menu");
    expect(await screen.findByRole("button", { name: "Move Starters up" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Move Mains down" })).toBeDisabled();
  });

  it("hides and restores categories", async () => {
    const api = mockApi({
      ...manager, ...data(),
      "DELETE /api/v1/hotels/h1/menu/categories/c2": { status: 204 },
      "PATCH /api/v1/hotels/h1/menu/categories/c3": { status: 200, body: { ...old, active: true } },
    });
    const ui = userEvent.setup();
    open("/h/h1/menu");
    await ui.click(await screen.findByRole("button", { name: "Hide Mains category" }));
    await ui.click(within(screen.getByRole("heading", { name: "Hidden categories" }).closest("div")!).getByRole("button", { name: "Restore" }));
    await screen.findByRole("heading", { name: "Hidden categories" });
    expect(api.count("DELETE /api/v1/hotels/h1/menu/categories/c2")).toBe(1);
    expect(api.calls.find((c) => c.key === "PATCH /api/v1/hotels/h1/menu/categories/c3")?.body).toEqual({ active: true });
  });

  it("switches an item off and on from the menu", async () => {
    const api = mockApi({ ...manager, ...data(), "PUT /api/v1/hotels/h1/menu/items/i1/availability": { status: 200, body: { ...tikka, available: false } } });
    const ui = userEvent.setup();
    open("/h/h1/menu");
    await ui.click(await screen.findByRole("switch", { name: "Paneer Tikka available" }));
    await screen.findByRole("switch", { name: "Paneer Tikka available" });
    expect(api.calls.find((c) => c.key === "PUT /api/v1/hotels/h1/menu/items/i1/availability")?.body).toEqual({ available: false });
  });

  it("restores a hidden item", async () => {
    const api = mockApi({ ...manager, ...data(), "PATCH /api/v1/hotels/h1/menu/items/i3": { status: 200, body: { ...dal, active: true } } });
    const ui = userEvent.setup();
    open("/h/h1/menu");
    const row = (await screen.findByText("Dal Makhani")).closest("li")!;
    await ui.click(within(row).getByRole("button", { name: "Restore" }));
    await screen.findByText("Dal Makhani");
    expect(api.calls.find((c) => c.key === "PATCH /api/v1/hotels/h1/menu/items/i3")?.body).toEqual({ active: true });
  });
});

describe("item editor", () => {
  it("adds an item with the price turned into paise, then opens it so a photo can be added", async () => {
    const api = mockApi({ ...manager, ...data(), "POST /api/v1/hotels/h1/menu/items": { status: 201, body: tikka }, "GET /api/v1/hotels/h1/menu/items/i1": { status: 200, body: tikka } });
    const ui = userEvent.setup();
    open("/h/h1/menu/items/new?category=c2");
    await ui.type(await screen.findByLabelText("Item name"), "Butter Naan");
    await ui.type(screen.getByLabelText("Price (rupees)"), "45.5");
    await ui.selectOptions(screen.getByLabelText("Food type"), "VEG");
    await ui.click(screen.getByRole("button", { name: "Add item" }));
    expect(await screen.findByRole("heading", { name: "Photo" })).toBeInTheDocument();
    expect(api.calls.find((c) => c.key === "POST /api/v1/hotels/h1/menu/items")?.body).toEqual({ categoryId: "c2", name: "Butter Naan", priceMinor: 4550, diet: "VEG" });
  });

  it("blocks a price that is not an amount", async () => {
    mockApi({ ...manager, ...data() });
    const ui = userEvent.setup();
    open("/h/h1/menu/items/new");
    await ui.type(await screen.findByLabelText("Item name"), "Naan");
    await ui.type(screen.getByLabelText("Price (rupees)"), "12.345");
    expect(screen.getByText("Enter an amount like 125 or 125.50")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add item" })).toBeDisabled();
  });

  it("shows the server's message for a duplicate item", async () => {
    mockApi({ ...manager, ...data(), "POST /api/v1/hotels/h1/menu/items": { status: 409, body: { code: "CONFLICT", detail: "An item with this name already exists in this category" } } });
    const ui = userEvent.setup();
    open("/h/h1/menu/items/new");
    await ui.type(await screen.findByLabelText("Item name"), "Paneer Tikka");
    await ui.type(screen.getByLabelText("Price (rupees)"), "125");
    await ui.click(screen.getByRole("button", { name: "Add item" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("already exists");
  });

  it("asks for a category first when there is none", async () => {
    mockApi({ ...manager, ...data([], []) });
    open("/h/h1/menu/items/new");
    expect(await screen.findByText(/Add a category first/)).toBeInTheDocument();
  });

  it("edits an item", async () => {
    const api = mockApi({
      ...manager, ...data(),
      "GET /api/v1/hotels/h1/menu/items/i2": { status: 200, body: wings },
      "PATCH /api/v1/hotels/h1/menu/items/i2": { status: 200, body: { ...wings, priceMinor: 25000 } },
    });
    const ui = userEvent.setup();
    open("/h/h1/menu/items/i2");
    const price = await screen.findByLabelText("Price (rupees)");
    expect(price).toHaveValue("225.50");
    await ui.clear(price);
    await ui.type(price, "250");
    await ui.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("Saved.")).toBeInTheDocument();
    expect(api.calls.find((c) => c.key === "PATCH /api/v1/hotels/h1/menu/items/i2")?.body).toEqual({
      categoryId: "c1", name: "Chicken Wings", description: "", priceMinor: 25000, diet: "NON_VEG",
    });
  });

  it("hides an item only after confirming", async () => {
    const api = mockApi({
      ...manager, ...data(),
      "GET /api/v1/hotels/h1/menu/items/i1": { status: 200, body: tikka },
      "DELETE /api/v1/hotels/h1/menu/items/i1": { status: 204 },
    });
    const ui = userEvent.setup();
    open("/h/h1/menu/items/i1");
    await ui.click(await screen.findByRole("button", { name: "Hide item" }));
    expect(api.count("DELETE /api/v1/hotels/h1/menu/items/i1")).toBe(0);
    await ui.click(screen.getByRole("button", { name: "Yes, hide it" }));
    expect(await screen.findByRole("heading", { name: "Menu" })).toBeInTheDocument();
    expect(api.count("DELETE /api/v1/hotels/h1/menu/items/i1")).toBe(1);
  });

  it("an unknown item says so", async () => {
    mockApi({ ...manager, ...data(), "GET /api/v1/hotels/h1/menu/items/zz": { status: 404, body: { code: "NOT_FOUND", detail: "Item not found" } } });
    open("/h/h1/menu/items/zz");
    expect(await screen.findByText("We could not find that item.")).toBeInTheDocument();
  });
});

describe("availability page", () => {
  const kitchen = base(["KITCHEN"], ["TOGGLE_AVAILABILITY", "KITCHEN_OPERATE"]);

  it("works for kitchen staff, hides hidden items and counts sold out", async () => {
    mockApi({ ...kitchen, ...data([starters, mains], [tikka, wings, dal]) });
    open("/h/h1/availability");
    expect(await screen.findByText("Paneer Tikka")).toBeInTheDocument();
    expect(within(screen.getByText("Sold out / unavailable").parentElement!).getByText("1")).toBeInTheDocument();
    expect(screen.queryByText("Dal Makhani")).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Menu" })).not.toBeInTheDocument();
  });

  it("searches and switches an item back on", async () => {
    const api = mockApi({ ...kitchen, ...data([starters, mains], [tikka, wings]), "PUT /api/v1/hotels/h1/menu/items/i2/availability": { status: 200, body: { ...wings, available: true } } });
    const ui = userEvent.setup();
    open("/h/h1/availability");
    await ui.type(await screen.findByPlaceholderText("Search menu items"), "wing");
    expect(screen.queryByText("Paneer Tikka")).not.toBeInTheDocument();
    await ui.click(screen.getByRole("switch", { name: "Chicken Wings available" }));
    await waitFor(() => expect(screen.getByRole("switch", { name: "Chicken Wings available" })).toBeChecked());
    expect(api.calls.find((c) => c.key === "PUT /api/v1/hotels/h1/menu/items/i2/availability")?.body).toEqual({ available: true });
  });

  it("is closed to people who cannot toggle availability", async () => {
    mockApi(base(["CASHIER"], ["TAKE_PAYMENT"]));
    open("/h/h1/availability");
    expect(await screen.findByText(/do not have access to item availability/)).toBeInTheDocument();
  });

  it("shows the server's refusal and keeps the old state", async () => {
    mockApi({ ...kitchen, ...data([starters], [tikka]), "PUT /api/v1/hotels/h1/menu/items/i1/availability": { status: 403, body: { code: "FORBIDDEN", detail: "You are not allowed to do this" } } });
    const ui = userEvent.setup();
    open("/h/h1/availability");
    await ui.click(await screen.findByRole("switch", { name: "Paneer Tikka available" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("not allowed");
    expect(screen.getByRole("switch", { name: "Paneer Tikka available" })).toBeChecked();
  });
});
