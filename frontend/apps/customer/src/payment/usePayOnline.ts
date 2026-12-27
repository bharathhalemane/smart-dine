import { newIdempotencyKey } from "@qr/api";
import { useCallback, useEffect, useRef, useState } from "react";
import { customerBilling } from "../api/customerApi";
import { loadRazorpay } from "./razorpay";

export type PayPhase =
  | { kind: "idle" }
  | { kind: "starting" }
  | { kind: "checkout" }
  | { kind: "confirming" }
  | { kind: "paid" }
  | { kind: "failed"; message: string }
  | { kind: "review" }
  | { kind: "unconfirmed" };

interface Options {
  /** Shown inside the payment window, for example "Table 4". */
  description: string;
  /** Called when an attempt ends in any way that changes the bill, so the page can reload it. */
  onSettled: () => void;
  pollMs?: number;
  maxPolls?: number;
}

const FAILED_TEXT =
  "The payment didn't go through. If any money was deducted, your bank normally returns it within a few days.";

/**
 * Starts an online payment, opens Razorpay Checkout, then waits for our server to confirm.
 * The browser never decides that a payment worked: the server learns it from Razorpay and we poll it.
 */
export function usePayOnline({ description, onSettled, pollMs = 2000, maxPolls = 30 }: Options) {
  const [phase, setPhase] = useState<PayPhase>({ kind: "idle" });
  const mounted = useRef(true);
  const busy = useRef(false);
  // The same key for the same amount makes a retry reuse the first attempt instead of creating a second one.
  const attempt = useRef<{ amount: number; key: string } | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const show = useCallback((next: PayPhase) => {
    if (mounted.current) setPhase(next);
  }, []);

  const settle = useCallback(
    (next: PayPhase) => {
      attempt.current = null;
      busy.current = false;
      show(next);
      onSettled();
    },
    [onSettled, show],
  );

  const waitForOutcome = useCallback(
    async (attemptId: string) => {
      show({ kind: "confirming" });
      for (let i = 0; i < maxPolls; i += 1) {
        try {
          const view = await customerBilling.onlineStatus(attemptId);
          if (view.status === "CAPTURED") return settle({ kind: "paid" });
          if (view.status === "FAILED" || view.status === "EXPIRED") return settle({ kind: "failed", message: FAILED_TEXT });
          if (view.status === "NEEDS_REVIEW" || view.status === "RESOLVED") return settle({ kind: "review" });
        } catch {
          // A dropped request is not an answer. Keep waiting.
        }
        await new Promise((resolve) => window.setTimeout(resolve, pollMs));
        if (!mounted.current) return;
      }
      busy.current = false;
      show({ kind: "unconfirmed" });
      onSettled();
    },
    [maxPolls, onSettled, pollMs, settle, show],
  );

  const pay = useCallback(
    async (amountMinor: number) => {
      if (busy.current) return;
      busy.current = true;
      show({ kind: "starting" });
      try {
        if (attempt.current?.amount !== amountMinor) {
          attempt.current = { amount: amountMinor, key: newIdempotencyKey() };
        }
        const start = await customerBilling.startOnline(attempt.current.key, amountMinor);
        if (start.status === "CAPTURED") return settle({ kind: "paid" });
        if (!start.keyId) throw new Error("missing key");

        const Razorpay = await loadRazorpay();
        let confirming = false;
        const checkout = new Razorpay({
          key: start.keyId,
          amount: start.amountMinor,
          currency: start.currency,
          order_id: start.providerOrderId,
          name: "Pay your bill",
          description,
          handler: () => {
            confirming = true;
            void waitForOutcome(start.attemptId);
          },
          modal: {
            ondismiss: () => {
              if (confirming) return;
              // Closed without paying, or paid and closed in the same moment: ask once before deciding.
              void customerBilling.onlineStatus(start.attemptId).then(
                (view) => (view.status === "CAPTURED" ? settle({ kind: "paid" }) : (busy.current = false, show({ kind: "idle" }))),
                () => (busy.current = false, show({ kind: "idle" })),
              );
            },
          },
        });
        show({ kind: "checkout" });
        checkout.open();
      } catch (error) {
        busy.current = false;
        const message =
          error instanceof Error && error.message === "Could not load the payment window"
            ? "The payment window could not be loaded. Check your connection and try again."
            : "Online payment is not available right now. Please pay at the counter or try again.";
        show({ kind: "failed", message });
      }
    },
    [description, settle, show, waitForOutcome],
  );

  return { phase, pay, working: phase.kind === "starting" || phase.kind === "checkout" || phase.kind === "confirming" };
}
