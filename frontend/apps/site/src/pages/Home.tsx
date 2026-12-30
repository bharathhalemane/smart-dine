import { ChefHat, ChevronRight, Printer, ReceiptIndianRupee, ScanLine, Smartphone, Utensils, Wallet } from "lucide-react";
import { Link } from "react-router-dom";
import { SampleBill } from "../components/SampleBill";
import { usePageTitle } from "../hooks";
import { platformFee, site } from "../site";

const steps = [
  { icon: ScanLine, title: "Scan the table's QR code", body: "No app to download. The menu opens in the phone's browser." },
  { icon: Utensils, title: "Order from the menu", body: "Pick dishes, sizes and add-ons. The order goes straight to the kitchen, and a waiter brings it to the table." },
  { icon: Wallet, title: "Pay your own bill", body: "Pay online, or tell the staff you will pay at the counter. Each guest at the table has their own bill." },
];

const features = [
  { icon: ChefHat, title: "A live kitchen screen", body: "New orders appear the moment a guest sends them. The kitchen accepts, cooks and marks them ready." },
  { icon: Smartphone, title: "A waiter screen for the floor", body: "Waiters see what is ready to serve, whose table is whose, and which tables are free to clear." },
  { icon: Printer, title: "Bills that print", body: "A4 or 58 and 80 mm receipt paper, with the restaurant's name, address and GSTIN, and a running bill number." },
  { icon: ReceiptIndianRupee, title: "Online payments to your bank", body: "Online payments are collected through Razorpay and transferred to the restaurant's bank account. Cash and UPI at the counter are recorded in the same place." },
];

export const Home = () => {
  usePageTitle();
  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-50 via-paper to-paper">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 md:grid-cols-[1.15fr_1fr] md:py-20">
          <div>
            <h1 className="font-display text-4xl font-extrabold leading-[1.05] text-brand-800 sm:text-5xl lg:text-6xl">
              Order and pay from the table, no waiting for the bill.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-slate-700">
              {site.name} puts a QR code on every table. Guests order and pay from their own phone. The restaurant gets a live kitchen screen, a waiter screen and printed bills, without any special hardware.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/contact" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-brand-700 px-5 font-semibold text-white hover:bg-brand-800">
                Talk to us about your restaurant <ChevronRight className="size-4" aria-hidden />
              </Link>
              <a href="#how" className="inline-flex min-h-12 items-center rounded-xl px-5 font-semibold text-brand-700 ring-1 ring-inset ring-brand-100 hover:bg-white">
                See how it works
              </a>
            </div>
          </div>
          <SampleBill />
        </div>
      </section>

      <section id="how" className="mx-auto max-w-6xl scroll-mt-4 px-4 py-16 sm:px-6">
        <h2 className="max-w-2xl font-display text-3xl font-extrabold text-brand-800">What a guest does</h2>
        <ol className="mt-8 grid gap-8 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="border-t-2 border-brand-700 pt-4">
              <p className="flex items-center gap-2 text-sm font-bold text-accent-500">
                <step.icon className="size-5" aria-hidden /> Step {index + 1}
              </p>
              <h3 className="mt-2 text-xl font-bold">{step.title}</h3>
              <p className="mt-2 text-slate-700">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="restaurants" className="scroll-mt-4 bg-white py-16">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 md:grid-cols-[1fr_1.4fr]">
          <div>
            <h2 className="font-display text-3xl font-extrabold text-brand-800">What the restaurant gets</h2>
            <p className="mt-4 text-slate-700">
              One system for the whole floor, built for a busy restaurant. It works on the phones and tablets you already have.
            </p>
          </div>
          <dl className="divide-y divide-brand-100">
            {features.map((feature) => (
              <div key={feature.title} className="flex gap-4 py-5 first:pt-0">
                <feature.icon className="mt-1 size-6 shrink-0 text-brand-600" aria-hidden />
                <div>
                  <dt className="text-lg font-bold">{feature.title}</dt>
                  <dd className="mt-1 text-slate-700">{feature.body}</dd>
                </div>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="pricing" className="mx-auto max-w-6xl scroll-mt-4 px-4 py-16 sm:px-6">
        <div className="max-w-3xl">
          <h2 className="font-display text-3xl font-extrabold text-brand-800">What it costs the guest</h2>
          <p className="mt-4 text-lg text-slate-700">
            Each guest's bill carries one separate line called <strong>Platform fee</strong>: {platformFee.base} plus {platformFee.gst}, which is{" "}
            <strong>{platformFee.amount}</strong>. It is shown on the bill before paying, is the same for cash and online payments, and is not mixed into the food price or the restaurant's tax.
          </p>
          <p className="mt-3 text-slate-700">
            Online payments are processed by Razorpay, which charges its own payment fee. Read how refunds work on the{" "}
            <Link to="/refunds" className="font-semibold text-brand-700 underline underline-offset-2">refunds and cancellation</Link> page.
          </p>
        </div>
      </section>
    </>
  );
};
