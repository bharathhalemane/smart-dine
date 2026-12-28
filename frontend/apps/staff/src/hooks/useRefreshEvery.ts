import { useEffect, useRef } from "react";

export const useRefreshEvery = (reload: () => void, everyMs: number): void => {
    const latest = useRef(reload);
    latest.current = reload;
    useEffect(() => {
        const timer = window.setInterval(() =>
            latest.current(), everyMs);
        return () => window.clearInterval(timer);
    }, [everyMs]);
};