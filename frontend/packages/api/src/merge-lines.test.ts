import { describe, expect, it } from "vitest";
import type { BillLine } from "./customer-billing";
import { mergeBillLines } from "./customer-billing";
import { mergePrintableLines } from "./floor";

const line = (over: Partial<BillLine> = {}): BillLine => ({
    orderId: "o1", customerLabel: "Guest 3", itemName: "Gobi manchurian dry", variantName: "Half", options: null,
    quantity: 1, unitPriceMinor: 4000, lineTotalMinor: 4000, note: null, type: "ITEM", ...over,
});

describe("mergeBillLines", () => {
    it("merges the same dish ordered again by the same guest and keeps the total", () => {
        const merged = mergeBillLines([line(), line({ orderId: "o2" }), line({ orderId: "o3", quantity: 2, lineTotalMinor: 8000 })]);
        expect(merged).toHaveLength(1);
        expect(merged[0]).toMatchObject({ quantity: 4, lineTotalMinor: 16000 });
    });

    it("keeps different guests apart, so who ordered what stays exact", () => {
        expect(mergeBillLines([line(), line({ customerLabel: "Guest 2" })])).toHaveLength(2);
    });

    it("keeps different sizes, add-ons, prices and notes apart", () => {
        const merged = mergeBillLines([
            line(), line({ variantName: "Full", unitPriceMinor: 8000, lineTotalMinor: 8000 }),
            line({ options: ["Extra spicy"] }), line({ note: "no onion" }),
        ]);
        expect(merged).toHaveLength(4);
    });

    it("does not change the input and keeps the first-seen order", () => {
        const input = [line({ itemName: "A" }), line({ itemName: "B" }), line({ itemName: "A" })];
        const merged = mergeBillLines(input);
        expect(merged.map((l) => l.itemName)).toEqual(["A", "B"]);
        expect(input[0]!.quantity).toBe(1);
    });
});

describe("mergePrintableLines", () => {
    it("merges identical dishes across the whole table", () => {
        const a = { name: "Chicken 65", variant: null, options: null, quantity: 1, unitPriceMinor: 16000, lineTotalMinor: 16000 };
        const merged = mergePrintableLines([a, { ...a }, { ...a, name: "Egg Omlette" }]);
        expect(merged.map((l) => [l.name, l.quantity, l.lineTotalMinor])).toEqual([["Chicken 65", 2, 32000], ["Egg Omlette", 1, 16000]]);
    });
});
