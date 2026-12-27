/** The parts of Razorpay Checkout this app uses. */
export interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  order_id: string;
  name: string;
  description: string;
  handler: () => void;
  modal: { ondismiss: () => void };
}

export interface RazorpayCheckout {
  open: () => void;
  on: (event: "payment.failed", callback: () => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayCheckout;
  }
}

const SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";

/** Adds Razorpay's script once and resolves when `window.Razorpay` is ready. */
export function loadRazorpay(): Promise<NonNullable<Window["Razorpay"]>> {
  if (window.Razorpay) return Promise.resolve(window.Razorpay);
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => (window.Razorpay ? resolve(window.Razorpay) : reject(new Error("Checkout did not start")));
    script.onerror = () => reject(new Error("Could not load the payment window"));
    document.head.appendChild(script);
  });
}
