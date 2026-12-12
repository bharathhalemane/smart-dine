package com.example.qrorder.billing.model;

import java.util.List;

/** One billed line. A copy of what the order recorded, so later menu edits never change a bill. */
public record BillLine(String orderId, String customerLabel, String itemName, String variantName,
                       List<String> options, int quantity, long unitPriceMinor, long lineTotalMinor, String note,
                       BillLineType type) {

    public BillLine {
        if (type == null) {
            type = BillLineType.ITEM;
        }
    }

    public BillLine(String orderId, String customerLabel, String itemName, String variantName,
                    List<String> options, int quantity, long unitPriceMinor, long lineTotalMinor, String note) {
        this(orderId, customerLabel, itemName, variantName, options, quantity, unitPriceMinor, lineTotalMinor,
                note, BillLineType.ITEM);
    }
}
