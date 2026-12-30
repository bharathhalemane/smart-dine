import type { ReactNode } from "react";
import { site } from "../site";

/** The frame every policy page shares: title, date and a readable column. */
export const Doc = ({ title, intro, children }: { title: string; intro: string; children: ReactNode }) => (
  <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
    <h1 className="font-display text-3xl font-extrabold text-brand-800 sm:text-4xl">{title}</h1>
    <p className="mt-2 text-sm text-slate-500">Effective {site.effectiveDate}</p>
    <p className="mt-5 text-lg text-slate-700">{intro}</p>
    <div className="mt-8 space-y-8">{children}</div>
  </article>
);

export const Part = ({ title, children }: { title: string; children: ReactNode }) => (
  <section>
    <h2 className="font-display text-xl font-bold text-brand-800">{title}</h2>
    <div className="mt-3 space-y-3 leading-relaxed text-slate-700">{children}</div>
  </section>
);

export const Bullets = ({ items }: { items: string[] }) => (
  <ul className="list-disc space-y-1.5 pl-5">
    {items.map((item) => <li key={item}>{item}</li>)}
  </ul>
);
