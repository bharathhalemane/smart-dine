import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { MenuPage } from "../pages/MenuPage";
import { mockApi } from "./mockApi";

const MENU = "GET /api/v1/customer/menu";
const PRICE = "POST /api/v1/customer/cart/price";
const ORDER = "POST /api/v1/customer/orders";

const menu = {
  hotelId: "h1", hotelName: "Spice Garden", currency: "INR",
  categories: [
    { id: "c1", name: "Starters", items: [
      { id: "i1", name: "Paneer Tikka", description: "Charred in the tandoor", priceMinor: 25000, diet: "VEG", available: true, variants: [], addOnGroups: [], imageUrl: null },
      { id: "i2", name: "Chicken 65", description: null, priceMinor: 28000, diet: "NON_VEG", available: true, variants: [], addOnGroups: [], imageUrl: null },
    ] },
    { id: "c2", name: "Biryani", items: [
      { id: "i3", name: "Dum Biryani", description: null, priceMinor: 30000, diet: "NON_VEG", available: true,
        variants: [{ id: "v1", name: "Half", priceDeltaMinor: 0 }, { id: "v2", name: "Full", priceDeltaMinor: 20000 }],
        addOnGroups: [{ id: "g1", name: "Extras", minSelect: 0, maxSelect: 2, options: [{ id: "o1", name: "Raita", priceMinor: 3000 }] }], imageUrl: null },
      { id: "i4", name: "Mutton Biryani", description: null, priceMinor: 45000, diet: "NON_VEG", available: false, variants: [], addOnGroups: [], imageUrl: null },
    ] },
  ],
};

const open = () =>
  render(
    <MemoryRouter initialEntries={["/menu"]}>
      <Routes>
        <Route path="/menu" element={<MenuPage />} />
        <Route path="/orders" element={<p>Orders page</p>} />
      </Routes>
    </MemoryRouter>,
  );

const routes = (extra = {}) => ({
  [MENU]: { status: 200, body: menu },
  [PRICE]: { status: 200, body: { currency: "INR", lines: [], subtotalMinor: 25000, totalQuantity: 1 } },
  ...extra,
});

describe("the menu", () => {
  it("shows category tabs and plain rupee prices with no dollars or calories", async () => {
    mockApi(routes());
    open();
    expect(await screen.findByText("Paneer Tikka")).toBeInTheDocument();

    const tabs = within(screen.getByRole("navigation", { name: "Menu categories" }));
    expect(tabs.getByRole("button", { name: "Starters" })).toBeInTheDocument();
    expect(tabs.getByRole("button", { name: "Biryani" })).toBeInTheDocument();
    expect(screen.getByText("₹250")).toBeInTheDocument();
    expect(screen.getByText("₹300")).toBeInTheDocument();
    expect(screen.getByText("onwards")).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/\$|cal\b/i);
  });

  it("adds a simple dish from its row and changes the amount there", async () => {
    mockApi(routes());
    const ui = userEvent.setup();
    open();
    await ui.click(await screen.findByRole("button", { name: "Add Paneer Tikka" }));

    expect(screen.getByText("1 item", { exact: false })).toBeInTheDocument();
    await ui.click(screen.getByRole("button", { name: "Add one more Paneer Tikka" }));
    expect(await screen.findByText(/2 items/)).toBeInTheDocument();
    await ui.click(screen.getByRole("button", { name: "Remove one Paneer Tikka" }));
    await ui.click(screen.getByRole("button", { name: "Remove one Paneer Tikka" }));
    expect(screen.queryByText(/item/, { selector: "span" })).not.toBeInTheDocument();
  });

  it("opens a sheet for a dish with sizes, and adds the chosen size and extras", async () => {
    mockApi(routes());
    const ui = userEvent.setup();
    open();
    await ui.click(await screen.findByRole("button", { name: "Add Dum Biryani" }));

    const sheet = within(screen.getByRole("dialog", { name: "Dum Biryani" }));
    expect(sheet.getByRole("button", { name: "Add item · ₹300" })).toBeInTheDocument();
    await ui.click(sheet.getByRole("radio", { name: /Full/ }));
    await ui.click(sheet.getByRole("checkbox", { name: /Raita/ }));
    await ui.click(sheet.getByRole("button", { name: "Add item · ₹530" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText("1 item", { exact: false })).toBeInTheDocument();
  });

  it("shows sold out dishes without an Add button", async () => {
    mockApi(routes());
    open();
    await screen.findByText("Mutton Biryani");
    expect(screen.getByText("Sold out")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add Mutton Biryani" })).not.toBeInTheDocument();
  });

  it("filters by search and by veg only", async () => {
    mockApi(routes());
    const ui = userEvent.setup();
    open();
    await screen.findByText("Chicken 65");

    await ui.click(screen.getByRole("button", { name: "Veg only" }));
    expect(screen.queryByText("Chicken 65")).not.toBeInTheDocument();
    expect(screen.getByText("Paneer Tikka")).toBeInTheDocument();
    expect(within(screen.getByRole("navigation", { name: "Menu categories" })).queryByRole("button", { name: "Biryani" })).not.toBeInTheDocument();

    await ui.type(screen.getByRole("searchbox", { name: "Search the menu" }), "zzz");
    expect(screen.getByText("No dishes match.")).toBeInTheDocument();
  });

  it("places the order with the chosen way to pay and goes to the orders page", async () => {
    const api = mockApi(routes({ [ORDER]: { status: 201, body: { id: "o1" } } }));
    const ui = userEvent.setup();
    open();
    await ui.click(await screen.findByRole("button", { name: "Add Paneer Tikka" }));
    await ui.click(screen.getByRole("button", { name: /View cart/ }));

    const cart = within(screen.getByRole("dialog", { name: "Your order" }));
    await ui.click(cart.getByRole("radio", { name: /Pay the restaurant/ }));
    await waitFor(() => expect(cart.getByRole("button", { name: "Place order" })).toBeEnabled());
    await ui.click(cart.getByRole("button", { name: "Place order" }));

    expect(await screen.findByText("Orders page")).toBeInTheDocument();
    const call = api.calls.find((c) => c.key === ORDER)!;
    expect(call.body).toMatchObject({ paymentSource: "DIRECT", lines: [{ itemId: "i1", quantity: 1 }] });
    expect(call.headers["Idempotency-Key"]).toMatch(/^[\w-]{16,64}$/);
  });
});
