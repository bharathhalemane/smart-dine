import { ApiError, NetworkError, type ProblemDetails } from "./errors";
import type { Session } from "./types";

export interface ApiClientOptions {
    baseUrl?: string;
    staffAuth?: boolean;
    onSignedOut?: () => void;
    fetchImpl?: typeof fetch;
}

export interface RequestOptions {
    body?: unknown;
    query?: Record<string, string | number | boolean | undefined | null>;
    headers?: Record<string, string>;
    idempotencyKey?: string;
    signal?: AbortSignal;
    asText?: boolean;
}

export function newIdempotencyKey(): string {
    return crypto.randomUUID();
}

const GUARD = { "X-Requested-With": "XMLHttpRequest" } as const;

export function createApiClient(options: ApiClientOptions = {}) {
    const baseUrl = (options.baseUrl ?? "").replace(/\/$/, "");
    const staffAuth = options.staffAuth ?? true;
    const doFetch = options.fetchImpl ?? ((...args: Parameters<typeof fetch>) => fetch(...args));
    
    let accessToken: string | null = null;

    let refreshing: Promise<Session | null> | null = null;

    function url(path: string, query?: RequestOptions["query"]): string {
        const u = new URL(baseUrl + path, "http://placeholder");
        for (const [key, value] of Object.entries(query ?? {})) {
            if (value !== undefined && value !== null) u.searchParams.set(key, String(value));
        }

        const rel = u.pathname + u.search;
        return baseUrl.startsWith("http") ? new URL(rel, baseUrl).toString() : rel;
    }

    async function send(
        method: string,
        path: string,
        opts: RequestOptions,
        withToken: boolean
    ): Promise<Response> {
        const headers: Record<string, string> = { Accept: "application/json", ...opts.headers };
        if (opts.body !== undefined) headers["Content-Type"] = "application/json";
        if (opts.idempotencyKey) headers["Idempotency-Key"] = opts.idempotencyKey;
        if (withToken && accessToken) headers["Authorization"] = `Bearer ${accessToken}`;
        try {
            return await doFetch(url(path, opts.query), {
                method,
                headers,
                body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
                credentials: "include",
                signal: opts.signal ?? null,
            });
        } catch (e) {
            if (e instanceof DOMException && e.name === "AbortError")throw e;
            throw new NetworkError(e);
        }
    }

    async function toError(response: Response): Promise<ApiError> {
        let problem: ProblemDetails = {};
        try {
            problem = (await response.json()) as ProblemDetails;            
        } catch {
            
        }
        return new ApiError(response.status, problem);
    }

    function refresh(): Promise<Session | null> {
        if(!refreshing) {
            refreshing = (async () => {
                const response = await send("POST", "/api/v1/auth/refresh", {
                    headers: { ...GUARD }
                }, false);
                if (response.status === 401) {
                    accessToken = null;
                    return null;
                }
                if (!response.ok) throw await toError(response);
                const session = (await response.json()) as Session;
                accessToken = session.accessToken;
                return session;
            })().finally(() => {
                refreshing = null;
            });            
        }
        return refreshing;
    }

    async function request<T>(method: string, path: string, opts: RequestOptions = {}): Promise<T> {
        let response = await send(method, path, opts, staffAuth);
        if (response.status === 401 && staffAuth) {
            const session = await refresh();
            if(!session){
                options.onSignedOut?.();
                throw await toError(response);
            }
            response = await send(method, path, opts, true);
        }
        if(!response.ok) throw await toError(response);
        const text = response.status === 204 ? "" : await response.text();
        if (opts.asText) return text as T;
        return (text ? JSON.parse(text) : undefined) as T;
    }

    return {
        get: <T>(path: string, opts?: RequestOptions) => request<T>("GET", path, opts),
        post: <T>(path: string, opts?: RequestOptions) => request<T>("POST", path, opts),
        put: <T>(path: string, opts?: RequestOptions) => request<T>("PUT", path, opts),
        patch: <T>(path: string, opts?: RequestOptions) => request<T>("PATCH", path, opts),
        delete: <T>(path: string, opts?: RequestOptions) => request<T>("DELETE", path, opts),

        async login(email: string, password: string): Promise<Session> {
            const response = await send("POST", "/api/v1/auth/login", { body: { email, password } }, false);
            if (!response.ok) throw await toError(response);
            const session = (await response.json()) as Session;
            accessToken = session.accessToken;
            return session;
        },

        restoreSession: refresh,

        async logout(): Promise<void> {
            try {
                const response = await send("POST", "/api/v1/auth/logout", {
                    headers: { ...GUARD }
                }, true);
                if (!response.ok && response.status !== 401) throw await toError(response);
            } finally {
                accessToken = null;
            }
        },

        isSignedIn: () => accessToken !== null,

        async reachable(): Promise<boolean> {
            try {
                // Any answer at all, even 401 or 404, proves the server can be reached; only a network failure means offline.
                await doFetch(url("/api/v1/health"), { method: "GET", headers: { Accept: "application/json" } });
                return true;
            } catch {
                return false;
            }
        },
    };
}

export type ApiClient = ReturnType<typeof createApiClient>;
