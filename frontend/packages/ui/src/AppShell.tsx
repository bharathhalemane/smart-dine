import type { ReactNode } from "react";

export interface AppShellProps {
    title : String;
    actions?: ReactNode;
    children: ReactNode;
}

export function AppShell({ title, actions, children }: AppShellProps) {
    return (
        <div className="flex min-h-dvh flex-col">
            <header className="sticky top-0 z-10 border-b border-stone-200 bg-white/90 backdrop-blur pt-[env(safe-area-inset-top)]">
                <div className="mx-auto flex h-14 w-full max-w-screen-xl items-center justify-between gap-3 px-4 sm:px-6">
                    <h1 className="truncate text-lg font-semibold">{title}</h1>
                    <div className="flex shrink-0 items-center gap-2">{actions}</div>
                </div>
            </header>
            <main className="mx-auto w-full max-w-screen-xl flex-1 px-4 py-4 pb-[max(1rem, env(safe-area-inset-bottom))] sm:px-6 sm:py-6">{children}</main>
        </div>
    );
}