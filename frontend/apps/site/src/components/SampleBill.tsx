/**
 * A printed bill, drawn the way the product prints it. It is the one moving thing on the page: the lines
 * appear one after another, once, as if the bill were being printed. Amounts are example figures.
 */
export const BILL_LINES = [
  { qty: 2, name: "Paneer Tikka", amount: "₹560.00" },
  { qty: 3, name: "Butter Naan", amount: "₹135.00" },
] as const;
export const BILL_TOTALS = {
  subtotal: "₹695.00",
  gst: "₹34.75",
  platformFee: "₹1.18",
  total: "₹730.93",
} as const;

const Row = ({ label, value, delay, strong }: { label: string; value: string; delay: number; strong?: boolean }) => (
  <div
    className={`flex justify-between gap-4 py-0.5 motion-safe:animate-print-line ${strong ? "mt-1 border-t border-slate-800 pt-1.5 text-base font-extrabold" : ""}`}
    style={{ animationDelay: `${delay}ms` }}
  >
    <dt>{label}</dt>
    <dd className="tabular-nums">{value}</dd>
  </div>
);

export const SampleBill = () => (
  <figure className="mx-auto w-full max-w-[19rem] rotate-1 sm:rotate-2">
    <div className="rounded-t-md border border-b-0 border-slate-300 bg-white px-5 pb-5 pt-4 font-mono text-[13px] leading-relaxed text-slate-900 shadow-[0_18px_40px_-18px_rgb(0_53_95/0.45)]">
      <div className="text-center">
        <p className="inline-block rounded border-2 border-slate-900 px-3 py-0.5 text-base font-extrabold tracking-wide">BILL</p>
        <p className="mt-2 text-base font-bold">Spice Garden</p>
        <p className="text-slate-600">Table T-8 · Bill no. 2612-0007</p>
      </div>
      <dl className="mt-3 border-t border-dashed border-slate-400 pt-2">
        {BILL_LINES.map((line, index) => (
          <Row key={line.name} label={`${line.qty} × ${line.name}`} value={line.amount} delay={300 + index * 220} />
        ))}
      </dl>
      <dl className="mt-2 border-t border-dashed border-slate-400 pt-2">
        <Row label="Subtotal" value={BILL_TOTALS.subtotal} delay={760} />
        <Row label="GST (5%)" value={BILL_TOTALS.gst} delay={980} />
        <Row label="Platform fee" value={BILL_TOTALS.platformFee} delay={1200} />
        <Row label="Total" value={BILL_TOTALS.total} delay={1420} strong />
      </dl>
    </div>
    {/* torn paper edge */}
    <div
      aria-hidden
      className="h-3 w-full bg-white drop-shadow-sm"
      style={{ clipPath: "polygon(0 0,100% 0,100% 40%,95% 100%,90% 40%,85% 100%,80% 40%,75% 100%,70% 40%,65% 100%,60% 40%,55% 100%,50% 40%,45% 100%,40% 40%,35% 100%,30% 40%,25% 100%,20% 40%,15% 100%,10% 40%,5% 100%,0 40%)" }}
    />
    <figcaption className="mt-3 text-center text-xs text-slate-500">Sample bill with example figures</figcaption>
  </figure>
);
