import { formatMoney, minorToInput, parseMoney } from "@qr/ui";
import { describe, expect, it } from "vitest";

describe("money", () => {
  it("shows paise as rupees, hiding .00", () => {
    expect(formatMoney(12500)).toBe("₹125");
    expect(formatMoney(12550)).toBe("₹125.50");
    expect(formatMoney(125000)).toBe("₹1,250");
    expect(formatMoney(-5000)).toBe("-₹50");
  });

  it("reads typed amounts into whole paise", () => {
    expect(parseMoney("125")).toBe(12500);
    expect(parseMoney("125.5")).toBe(12550);
    expect(parseMoney("125.05")).toBe(12505);
    expect(parseMoney("₹ 1,250")).toBe(125000);
    expect(parseMoney("0.1")).toBe(10);
    expect(parseMoney("19.99")).toBe(1999); // floating point would give 1998.9999999999998
  });

  it("refuses what is not an amount", () => {
    expect(parseMoney("")).toBeNull();
    expect(parseMoney("abc")).toBeNull();
    expect(parseMoney("12.345")).toBeNull();
    expect(parseMoney("1e3")).toBeNull();
    expect(parseMoney("-5")).toBeNull();
  });

  it("allows a negative amount only when asked (size price differences)", () => {
    expect(parseMoney("-20", { allowNegative: true })).toBe(-2000);
  });

  it("fills a text box from paise", () => {
    expect(minorToInput(12550)).toBe("125.50");
    expect(minorToInput(12500)).toBe("125");
    expect(minorToInput(5)).toBe("0.05");
    expect(minorToInput(-2000)).toBe("-20");
  });
});
