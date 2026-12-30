import { Mail } from "lucide-react";
import type { ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { site } from "../site";
import { Mark } from "./Mark";

const nav = [
  { to: "/#how", label: "How it works" },
  { to: "/#restaurants", label: "For restaurants" },
  { to: "/contact", label: "Contact" },
];

const legal = [
  { to: "/terms", label: "Terms and conditions" },
  { to: "/privacy", label: "Privacy policy" },
  { to: "/refunds", label: "Refunds and cancellation" },
  { to: "/contact", label: "Contact us" },
];

const ScrollToHash = () => {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
};

export const Layout = (): ReactNode => (
  <div className="flex min-h-dvh flex-col">
    <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2">
      Skip to content
    </a>
    <ScrollToHash />
    <header className="border-b border-brand-100/70 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5" aria-label={`${site.name} home`}>
          <Mark />
          <span className="font-display text-xl font-extrabold tracking-tight text-brand-700">{site.name}</span>
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1 text-sm font-semibold text-brand-800 sm:gap-4">
          {nav.map((item) => (
            <Link key={item.to} to={item.to} className="hidden rounded-lg px-2 py-2 hover:bg-brand-50 sm:inline-block">
              {item.label}
            </Link>
          ))}
          <Link to="/contact" className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-brand-700 px-3.5 text-white hover:bg-brand-800 sm:ml-2">
            <Mail className="size-4" aria-hidden /> Get in touch
          </Link>
        </nav>
      </div>
    </header>

    <main id="main" className="flex-1">
      <Outlet />
    </main>

    <footer className="border-t border-brand-100 bg-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-[1.4fr_1fr_1fr] sm:px-6">
        <div>
          <div className="flex items-center gap-2.5">
            <Mark className="size-7" />
            <span className="font-display text-lg font-extrabold text-brand-700">{site.name}</span>
          </div>
          <p className="mt-3 max-w-xs text-sm text-slate-600">
            Guests scan a QR code at the table, order and pay from their phone. Restaurants run the kitchen, the floor and the bills from one place.
          </p>
        </div>
        <nav aria-label="Policies">
          <p className="text-sm font-bold">Policies</p>
          <ul className="mt-3 space-y-2 text-sm">
            {legal.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} className="text-brand-700 underline-offset-2 hover:underline">{item.label}</NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <address className="text-sm not-italic text-slate-700">
          <p className="font-bold text-ink">{site.legalName}</p>
          <p className="mt-3">{site.addressLine}</p>
          <p>{site.city}, {site.state} {site.pincode}</p>
          <p className="mt-2">{site.email}</p>
          <p>{site.phone}</p>
        </address>
      </div>
      <p className="border-t border-brand-100 px-4 py-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} {site.legalName}. {site.domain}
      </p>
    </footer>
  </div>
);
