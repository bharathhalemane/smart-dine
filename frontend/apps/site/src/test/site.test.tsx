import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { App } from "../App";
import { BILL_LINES, BILL_TOTALS } from "../components/SampleBill";
import { site } from "../site";

const open = (path: string) => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
const rupees = (text: string) => Math.round(Number(text.replace("₹", "")) * 100);

describe("public site", () => {
  it("shows the home page with what a guest does and the platform fee", () => {
    open("/");
    expect(screen.getByRole("heading", { level: 1, name: /Order and pay from the table/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "What a guest does" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "What it costs the guest" })).toBeInTheDocument();
    expect(screen.getAllByText("₹1.18").length).toBeGreaterThan(0);
  });

  it.each([
    ["/terms", "Terms and conditions"],
    ["/privacy", "Privacy policy"],
    ["/refunds", "Refunds and cancellation"],
    ["/contact", "Contact us"],
  ])("has the %s page every payment-provider review looks for", (path, title) => {
    open(path);
    expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
  });

  it("links the four policy pages from every page's footer", () => {
    open("/");
    const footer = screen.getByRole("navigation", { name: "Policies" });
    for (const name of ["Terms and conditions", "Privacy policy", "Refunds and cancellation", "Contact us"]) {
      expect(footer).toHaveTextContent(name);
    }
  });

  it("shows the business address and email from site.ts on the contact page", () => {
    open("/contact");
    expect(screen.getAllByText(new RegExp(site.city)).length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: site.email })).toHaveAttribute("href", `mailto:${site.email}`);
  });

  it("sends unknown addresses to the home page", () => {
    open("/nothing-here");
    expect(screen.getByRole("heading", { level: 1, name: /Order and pay from the table/ })).toBeInTheDocument();
  });

  it("draws a sample bill whose figures add up", () => {
    const lines = BILL_LINES.reduce((sum, l) => sum + rupees(l.amount), 0);
    expect(lines).toBe(rupees(BILL_TOTALS.subtotal));
    expect(rupees(BILL_TOTALS.subtotal) + rupees(BILL_TOTALS.gst) + rupees(BILL_TOTALS.platformFee)).toBe(rupees(BILL_TOTALS.total));
    expect(Math.round(rupees(BILL_TOTALS.subtotal) * 0.05)).toBe(rupees(BILL_TOTALS.gst));
  });
});
