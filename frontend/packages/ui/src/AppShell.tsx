import type { ReactNode } from "react";

export interface AppShellProps {
  title: string;
  /** Right side of the header: a user menu, a sign-out button. */
  actions?: ReactNode;
  children: ReactNode;
}

/**
 * The frame every screen sits in. Mobile first: a compact sticky header, content with 16px side padding that
 * widens to 24px on tablets and is capped and centred on large screens. min-h-dvh keeps the page full height
 * even when a phone's address bar shows or hides; the safe-area padding keeps content clear of notches.
 * The thin gradient line under the header is the one bit of decoration in the frame.
 */
export function AppShell({ title, actions, children }: AppShellProps) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 bg-white/80 pt-[env(safe-area-inset-top)] shadow-[0_1px_0_rgb(15_31_29/0.06)] backdrop-blur-xl">
        <div className="mx-auto flex h-14 w-full max-w-screen-xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-gradient shadow-sm shadow-brand-900/25" aria-hidden="true">
              <svg viewBox="0 0 16 16" className="size-4 text-white" fill="currentColor">
                <rect x="1.5" y="1.5" width="5" height="5" rx="1.2" />
                <rect x="9.5" y="1.5" width="5" height="5" rx="1.2" opacity="0.7" />
                <rect x="1.5" y="9.5" width="5" height="5" rx="1.2" opacity="0.7" />
                <rect x="9.5" y="9.5" width="2.2" height="2.2" rx="0.6" />
                <rect x="12.3" y="12.3" width="2.2" height="2.2" rx="0.6" />
              </svg>
            </span>
            <h1 className="truncate font-display text-lg font-semibold tracking-tight">{title}</h1>
          </div>
          <div className="flex shrink-0 items-center gap-2">{actions}</div>
        </div>
        <div className="h-0.5 bg-accent-line opacity-80" aria-hidden="true" />
      </header>
      <main className="mx-auto w-full max-w-screen-xl flex-1 animate-page-in px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-6">
        {children}
      </main>
    </div>
  );
}
