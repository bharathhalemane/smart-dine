import { Card } from "@qr/ui";
import type { ReactNode } from "react";

/** The frame of every signed-out screen: centred card, full width on a phone, 28rem on larger screens. */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh items-start justify-center px-4 pb-8 pt-[max(2rem,env(safe-area-inset-top))] sm:items-center sm:pt-8">
      <div className="w-full max-w-md">
        <div className="mb-5 flex items-center justify-center gap-2.5" aria-hidden="true">
          <span className="grid size-10 place-items-center rounded-xl bg-brand-gradient shadow-md shadow-brand-900/25">
            <svg viewBox="0 0 16 16" className="size-5 text-white" fill="currentColor">
              <rect x="1.5" y="1.5" width="5" height="5" rx="1.2" />
              <rect x="9.5" y="1.5" width="5" height="5" rx="1.2" opacity="0.7" />
              <rect x="1.5" y="9.5" width="5" height="5" rx="1.2" opacity="0.7" />
              <rect x="9.5" y="9.5" width="2.2" height="2.2" rx="0.6" />
              <rect x="12.3" y="12.3" width="2.2" height="2.2" rx="0.6" />
            </svg>
          </span>
          <span className="font-display text-xl font-semibold tracking-tight text-brand-900">QR Order</span>
        </div>
        <Card className="animate-pop-in sm:p-8">
          <h1 className="font-display text-2xl font-semibold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-stone-600">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </Card>
      </div>
    </div>
  );
}
