/**
 * The business details shown on every page and in the policies.
 * Replace every "TODO:" value with your real details before publishing. Razorpay's review reads these pages,
 * so they must match your KYC documents. `pnpm --filter @qr/site check` lists what is still missing,
 * and a deploy on Vercel or Netlify stops until it is all filled in.
 */
export const site = {
  name: "Smartreso",
  domain: "",
  effectiveDate: "30 December 2026",
  /** Your name, or the registered name of the business, exactly as on your PAN or registration. */
  legalName: "legal name",
  email: "bharathhalemane143@gmail.com",
  phone: "+91 986366946276",
  addressLine: "Vidyanagar",
  city: "Bengaluru",
  state: "Karnataka",
  pincode: "562157",
  /** The person who answers complaints (required for platforms in India). Can be you. */
  grievanceOfficer:"Bharath",
} as const;

export const platformFee = { amount: "₹1.18", base: "₹1", gst: "18% GST" } as const;
