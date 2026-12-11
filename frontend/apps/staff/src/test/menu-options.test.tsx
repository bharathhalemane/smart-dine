import { render, screen, within } from "@testing-library/react";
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

const starters = { id: "c1", name: "Starters", description: null, sortOrder: 0, active: true, createdAt: "x" };
const baseItem = {
  id: "i1", categoryId: "c1", name: "Paneer Tikka", description: null, priceMinor: 20000, currency: "INR", diet: "VEG", sortOrder: 0,
  active: true, available: true, createdAt: "x", variants: [], addOnGroups: [], imageUrl: null,
};
type Routes = Parameters<typeof mockApi>[0];
const page = (item: object, extra: Routes = {}): Routes => ({
  "POST /api/v1/auth/refresh": { status: 200, body: session() },
  "GET /api/v1/hotels/h1": { status: 200, body: hotelA },
  "GET /api/v1/hotels/h1/me/permissions": { status: 200, body: { roles: ["MANAGER"], permissions: ["MANAGE_MENU"] } },
  "GET /api/v1/hotels/h1/menu/categories": { status: 200, body: [starters] },
  "GET /api/v1/hotels/h1/menu/items/i1": { status: 200, body: item },
  ...extra,
});

const png = (name = "tikka.png", size?: number) => {
  const file = new File(["x"], name, { type: "image/png" });
  if (size) Object.defineProperty(file, "size", { value: size });
  return file;
};
const STORAGE = "https://storage.test/menu/a.png";
const ticket = { assetId: "a1", maxBytes: 5 * 1024 * 1024, upload: { method: "PUT", url: STORAGE, headers: { "Content-Type": "image/png", "x-amz-meta": "1" }, expiresAt: "2026-12-06T10:00:00Z" } };

describe("photo", () => {
  it("uploads straight to storage, confirms with the server, then attaches the photo", async () => {
    let storageHeaders: Record<string, string> = {};
    const api = mockApi(page(baseItem, {
      "POST /api/v1/hotels/h1/media/uploads": { status: 201, body: ticket },
      [`PUT ${STORAGE}`]: (_b: unknown, h: Record<string, string>) => { storageHeaders = h; return { status: 200 }; },
      "POST /api/v1/hotels/h1/media/a1/complete": { status: 200, body: { assetId: "a1", status: "READY", url: "https://cdn.test/a.png" } },
      "PUT /api/v1/hotels/h1/menu/items/i1/image": { status: 200, body: { ...baseItem, imageUrl: "https://cdn.test/a.png" } },
    }));
    const ui = userEvent.setup();
    open("/h/h1/menu/items/i1");
    await ui.upload(await screen.findByLabelText("Choose a photo file"), png());

    expect(await screen.findByAltText("Photo of Paneer Tikka")).toHaveAttribute("src", "https://cdn.test/a.png");
    expect(api.calls.map((c) => c.key).filter((k) => !k.startsWith("GET") && !k.includes("auth"))).toEqual([
      "POST /api/v1/hotels/h1/media/uploads", `PUT ${STORAGE}`, "POST /api/v1/hotels/h1/media/a1/complete", "PUT /api/v1/hotels/h1/menu/items/i1/image",
    ]);
    expect(api.calls.find((c) => c.key === "POST /api/v1/hotels/h1/media/uploads")?.body).toEqual({ purpose: "MENU_ITEM", contentType: "image/png", sizeBytes: 1 });
    expect(storageHeaders).toEqual({ "Content-Type": "image/png", "x-amz-meta": "1" });
    expect(api.calls.find((c) => c.key === "PUT /api/v1/hotels/h1/menu/items/i1/image")?.body).toEqual({ assetId: "a1" });
    expect(screen.getByRole("button", { name: "Replace photo" })).toBeInTheDocument();
  });

  it("refuses a file that is not a photo without asking the server", async () => {
    const api = mockApi(page(baseItem));
    const ui = userEvent.setup({ applyAccept: false });
    open("/h/h1/menu/items/i1");
    await ui.upload(await screen.findByLabelText("Choose a photo file"), new File(["hi"], "notes.txt", { type: "text/plain" }));
    expect(await screen.findByText("Use a JPG, PNG or WebP photo.")).toBeInTheDocument();
    expect(api.count("POST /api/v1/hotels/h1/media/uploads")).toBe(0);
  });

  it("refuses a photo over 5 MB without asking the server", async () => {
    const api = mockApi(page(baseItem));
    const ui = userEvent.setup();
    open("/h/h1/menu/items/i1");
    await ui.upload(await screen.findByLabelText("Choose a photo file"), png("big.png", 6 * 1024 * 1024));
    expect(await screen.findByText(/too big. Photos can be at most 5 MB/)).toBeInTheDocument();
    expect(api.count("POST /api/v1/hotels/h1/media/uploads")).toBe(0);
  });

  it("explains when the storage refuses the file, and attaches nothing", async () => {
    const api = mockApi(page(baseItem, {
      "POST /api/v1/hotels/h1/media/uploads": { status: 201, body: ticket },
      [`PUT ${STORAGE}`]: { status: 403 },
    }));
    const ui = userEvent.setup();
    open("/h/h1/menu/items/i1");
    await ui.upload(await screen.findByLabelText("Choose a photo file"), png());
    expect(await screen.findByText(/image storage refused the photo/)).toBeInTheDocument();
    expect(api.count("PUT /api/v1/hotels/h1/menu/items/i1/image")).toBe(0);
  });

  it("explains when the storage cannot be reached", async () => {
    mockApi(page(baseItem, {
      "POST /api/v1/hotels/h1/media/uploads": { status: 201, body: ticket },
      [`PUT ${STORAGE}`]: (() => { throw new TypeError("Failed to fetch"); }) as unknown as () => never,
    }));
    const ui = userEvent.setup();
    open("/h/h1/menu/items/i1");
    await ui.upload(await screen.findByLabelText("Choose a photo file"), png());
    expect(await screen.findByText(/could not reach the image storage/)).toBeInTheDocument();
  });

  it("tells the person when the server rejects the uploaded file", async () => {
    const api = mockApi(page(baseItem, {
      "POST /api/v1/hotels/h1/media/uploads": { status: 201, body: ticket },
      [`PUT ${STORAGE}`]: { status: 200 },
      "POST /api/v1/hotels/h1/media/a1/complete": { status: 200, body: { assetId: "a1", status: "REJECTED", url: null } },
    }));
    const ui = userEvent.setup();
    open("/h/h1/menu/items/i1");
    await ui.upload(await screen.findByLabelText("Choose a photo file"), png());
    expect(await screen.findByText(/could not be used as a photo/)).toBeInTheDocument();
    expect(api.count("PUT /api/v1/hotels/h1/menu/items/i1/image")).toBe(0);
  });

  it("removes a photo only after confirming", async () => {
    const api = mockApi(page({ ...baseItem, imageUrl: "https://cdn.test/a.png" }, {
      "DELETE /api/v1/hotels/h1/menu/items/i1/image": { status: 200, body: baseItem },
    }));
    const ui = userEvent.setup();
    open("/h/h1/menu/items/i1");
    await ui.click(await screen.findByRole("button", { name: "Remove photo" }));
    expect(api.count("DELETE /api/v1/hotels/h1/menu/items/i1/image")).toBe(0);
    await ui.click(screen.getByRole("button", { name: "Yes, remove" }));
    expect(await screen.findByText("No photo yet")).toBeInTheDocument();
  });
});

describe("sizes", () => {
  it("adds sizes, converts differences to paise (negative allowed) and keeps existing ids", async () => {
    const withHalf = { ...baseItem, variants: [{ id: "v1", name: "Half", priceDeltaMinor: -5000 }, { id: "v2", name: "Full", priceDeltaMinor: 0 }] };
    const api = mockApi(page(withHalf, { "PUT /api/v1/hotels/h1/menu/items/i1/variants": { status: 200, body: { ...withHalf, variants: [...withHalf.variants, { id: "v3", name: "Family", priceDeltaMinor: 12050 }] } } }));
    const ui = userEvent.setup();
    open("/h/h1/menu/items/i1");
    expect(await screen.findByLabelText("Size 1 price difference (rupees)")).toHaveValue("-50");
    await ui.click(screen.getByRole("button", { name: "Add a size" }));
    await ui.type(screen.getByLabelText("Size 3 name"), "Family");
    await ui.type(screen.getByLabelText("Size 3 price difference (rupees)"), "120.5");
    expect(screen.getByText("Customer pays ₹320.50")).toBeInTheDocument();
    await ui.click(screen.getByRole("button", { name: "Save sizes" }));
    expect(await screen.findByText("Sizes saved.")).toBeInTheDocument();
    expect(api.calls.find((c) => c.key === "PUT /api/v1/hotels/h1/menu/items/i1/variants")?.body).toEqual({
      variants: [{ id: "v1", name: "Half", priceDeltaMinor: -5000 }, { id: "v2", name: "Full", priceDeltaMinor: 0 }, { name: "Family", priceDeltaMinor: 12050 }],
    });
  });

  it("will not save a single size, a repeated name or a price below zero", async () => {
    mockApi(page(baseItem));
    const ui = userEvent.setup();
    open("/h/h1/menu/items/i1");
    await ui.click(await screen.findByRole("button", { name: "Add a size" }));
    await ui.type(screen.getByLabelText("Size 1 name"), "Half");
    expect(screen.getByText(/Add at least two sizes/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save sizes" })).toBeDisabled();

    await ui.click(screen.getByRole("button", { name: "Add a size" }));
    await ui.type(screen.getByLabelText("Size 2 name"), "half");
    await ui.type(screen.getByLabelText("Size 2 price difference (rupees)"), "10");
    expect(screen.getByText("Two sizes cannot have the same name")).toBeInTheDocument();

    await ui.clear(screen.getByLabelText("Size 2 name"));
    await ui.type(screen.getByLabelText("Size 2 name"), "Full");
    await ui.clear(screen.getByLabelText("Size 2 price difference (rupees)"));
    await ui.type(screen.getByLabelText("Size 2 price difference (rupees)"), "-250");
    expect(screen.getByText("This would make the price below zero")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save sizes" })).toBeDisabled();
  });

  it("clears all sizes by removing them and saving", async () => {
    const withSizes = { ...baseItem, variants: [{ id: "v1", name: "Half", priceDeltaMinor: -5000 }, { id: "v2", name: "Full", priceDeltaMinor: 0 }] };
    const api = mockApi(page(withSizes, { "PUT /api/v1/hotels/h1/menu/items/i1/variants": { status: 200, body: baseItem } }));
    const ui = userEvent.setup();
    open("/h/h1/menu/items/i1");
    await ui.click(await screen.findByRole("button", { name: "Remove size 2" }));
    await ui.click(screen.getByRole("button", { name: "Remove size 1" }));
    await ui.click(screen.getByRole("button", { name: "Save sizes" }));
    await screen.findByText("Sizes saved.");
    expect(api.calls.find((c) => c.key === "PUT /api/v1/hotels/h1/menu/items/i1/variants")?.body).toEqual({ variants: [] });
  });

  it("shows the server's refusal", async () => {
    const withSizes = { ...baseItem, variants: [{ id: "v1", name: "Half", priceDeltaMinor: -5000 }, { id: "v2", name: "Full", priceDeltaMinor: 0 }] };
    mockApi(page(withSizes, { "PUT /api/v1/hotels/h1/menu/items/i1/variants": { status: 400, body: { code: "VALIDATION_FAILED", detail: "Variant names must not be blank or repeated" } } }));
    const ui = userEvent.setup();
    open("/h/h1/menu/items/i1");
    await ui.click(await screen.findByRole("button", { name: "Save sizes" }));
    expect(await screen.findByText(/must not be blank or repeated/)).toBeInTheDocument();
  });
});

describe("extras", () => {
  it("adds a group with options and saves it", async () => {
    const saved = { ...baseItem, addOnGroups: [{ id: "g1", name: "Toppings", minSelect: 0, maxSelect: 2, options: [{ id: "o1", name: "Cheese", priceMinor: 2000 }, { id: "o2", name: "Olives", priceMinor: 1500 }] }] };
    const api = mockApi(page(baseItem, { "PUT /api/v1/hotels/h1/menu/items/i1/add-on-groups": { status: 200, body: saved } }));
    const ui = userEvent.setup();
    open("/h/h1/menu/items/i1");
    await ui.click(await screen.findByRole("button", { name: "Add a group" }));
    const group = screen.getByRole("group", { name: "Extras group 1" });
    await ui.type(within(group).getByLabelText("Group name"), "Toppings");
    await ui.clear(within(group).getByLabelText("Pick at most"));
    await ui.type(within(group).getByLabelText("Pick at most"), "2");
    await ui.type(within(group).getByLabelText("Option 1"), "Cheese");
    await ui.clear(within(group).getAllByLabelText("Extra (rupees)")[0]!);
    await ui.type(within(group).getAllByLabelText("Extra (rupees)")[0]!, "20");
    await ui.click(within(group).getByRole("button", { name: "Add option" }));
    await ui.type(within(group).getByLabelText("Option 2"), "Olives");
    await ui.clear(within(group).getAllByLabelText("Extra (rupees)")[1]!);
    await ui.type(within(group).getAllByLabelText("Extra (rupees)")[1]!, "15");
    await ui.click(screen.getByRole("button", { name: "Save extras" }));

    expect(await screen.findByText("Extras saved.")).toBeInTheDocument();
    expect(api.calls.find((c) => c.key === "PUT /api/v1/hotels/h1/menu/items/i1/add-on-groups")?.body).toEqual({
      groups: [{ name: "Toppings", minSelect: 0, maxSelect: 2, options: [{ name: "Cheese", priceMinor: 2000 }, { name: "Olives", priceMinor: 1500 }] }],
    });
  });

  it("blocks a maximum larger than the number of options", async () => {
    mockApi(page(baseItem));
    const ui = userEvent.setup();
    open("/h/h1/menu/items/i1");
    await ui.click(await screen.findByRole("button", { name: "Add a group" }));
    const group = screen.getByRole("group", { name: "Extras group 1" });
    await ui.type(within(group).getByLabelText("Group name"), "Toppings");
    await ui.type(within(group).getByLabelText("Option 1"), "Cheese");
    await ui.clear(within(group).getByLabelText("Pick at most"));
    await ui.type(within(group).getByLabelText("Pick at most"), "3");
    expect(within(group).getByText("Maximum cannot be more than the number of options")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save extras" })).toBeDisabled();
  });

  it("flags repeated option names and a group with no options", async () => {
    mockApi(page(baseItem));
    const ui = userEvent.setup();
    open("/h/h1/menu/items/i1");
    await ui.click(await screen.findByRole("button", { name: "Add a group" }));
    const group = screen.getByRole("group", { name: "Extras group 1" });
    await ui.type(within(group).getByLabelText("Group name"), "Toppings");
    await ui.type(within(group).getByLabelText("Option 1"), "Cheese");
    await ui.click(within(group).getByRole("button", { name: "Add option" }));
    await ui.type(within(group).getByLabelText("Option 2"), "cheese");
    expect(within(group).getByText(/"cheese" is listed twice/)).toBeInTheDocument();
    await ui.click(within(group).getByRole("button", { name: "Remove option 2 from group 1" }));
    await ui.click(within(group).getByRole("button", { name: "Remove option 1 from group 1" }));
    expect(within(group).getByText("Add at least one option")).toBeInTheDocument();
  });

  it("shows existing extras and the server's refusal", async () => {
    const withGroup = { ...baseItem, addOnGroups: [{ id: "g1", name: "Spice", minSelect: 1, maxSelect: 1, options: [{ id: "o1", name: "Mild", priceMinor: 0 }] }] };
    mockApi(page(withGroup, { "PUT /api/v1/hotels/h1/menu/items/i1/add-on-groups": { status: 400, body: { code: "VALIDATION_FAILED", detail: "Unknown or repeated group id" } } }));
    const ui = userEvent.setup();
    open("/h/h1/menu/items/i1");
    const group = await screen.findByRole("group", { name: "Extras group 1" });
    expect(within(group).getByLabelText("Group name")).toHaveValue("Spice");
    await ui.click(screen.getByRole("button", { name: "Save extras" }));
    expect(await screen.findByText(/Unknown or repeated group id/)).toBeInTheDocument();
  });
});
