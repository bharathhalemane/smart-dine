import { useEffect, useState } from "react";

export interface Loaded<T> {
    data: T | undefined;
    error: unknown;
    loading: boolean;
    reload: () => void;
}

export const useLoad=<T>(load: () => Promise<T>, key: string): Loaded<T> => {
    const [state, setState] = useState<{ key: string; done?: boolean; data?: T; error?: unknown }>({ key: "" });
    const [tick, setTick] = useState(0);

    useEffect(() => {
        let current = true;
        load().then(
            (data) => current && setState({ key, done: true, data }),
            (error: unknown) => current && setState({ key,done: true, error }),
        );
        return () => {
            current = false;
        };
    }, [key, tick]);

    const fresh = state.key === key;
    return {
        data: fresh ? state.data : undefined,
        error: fresh ? state.error : undefined,
        loading: !fresh || !state.done,
        reload: () => setTick((t) => t + 1),
    };
}