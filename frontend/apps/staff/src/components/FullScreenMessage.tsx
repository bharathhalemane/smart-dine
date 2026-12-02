import type { ReactNode } from "react";

export const FullScreenMessage = ({ children }: { children: ReactNode }) => {
    return <div className="grid min-h-dvh place-items-center p-6 text-stone-600">{ children }</div>
}