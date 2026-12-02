import { Card } from "@qr/ui";
import type { ReactNode } from "react";

export const AuthLayout = ({ title, subtitle, children }: { title: string; subtitle?: string, children: ReactNode }) => {
    return (
        <div className="flex min-h-dvh items-start justify-center px-4 pb-8 pt-[max92rem,env(safe-area-inset-top))] sm:items-center sm:pt-8">
            <div className="w-full max-w-md">
                <p className="mb-4 text-center text-sm font-semibold uppercase tracking-wide text-brand-700">QR Order</p>
                <Card className="sm:p-8">
                    <h1 className="text-xl font-semibold">{title}</h1>
                    {subtitle && <p className="mt-1 text-sm text-stone-600">{subtitle}</p>}
                    <div className="mt-6">{ children }</div>
                </Card>
            </div>
        </div>
    )
}