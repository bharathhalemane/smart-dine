import {describe, expect, it, vi} from "vitest";
import {ApiError, NetworkError, createApiClient} from "./index";

const session = (token: string) => ({
    accessToken: token,
    tokenType: "Bearer",
    expiresInSeconds: 900,
    user: { id: "u1", email: "a@b.c", name: "A", emailVerified: true },
});

function json(status: number, body?: unknown): Response{
    return new Response(body === undefined ? null : JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json" },
    });
}

type Handler = (url: string, init: RequestInit) => Response | Promise<Response>;

function fake(handler: Handler) {
    const calls: { url: string; init: RequestInit }[] = [];
    const fetchImpl = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const call = { url: String(input), init: init ?? {} };
        calls.push(call);
        return handler(call.url, call.init);
    }) as unknown as typeof fetch;
    return { fetchImpl, calls };
}

const header = (init: RequestInit, name: string) => (init.headers as Record<string, string>)[name];


describe("api client", () => {
    it("signs in, keeps the token in memory and sends it on later requests", async () => {
        const { fetchImpl, calls } = fake((url) => url.endsWith("/auth/login") ? json(200, session("t1")) : json(200, { ok: true }),);
        const api = createApiClient({ fetchImpl });

        await api.login("a@b.c", "secret-password");
        await api.get("/api/v1/things");

        expect(api.isSignedIn()).toBe(true);
        expect(header(calls[1]!.init, "Authorization")).toBe("Bearer t1");
        expect(calls[1]!.init.credentials).toBe("include");
    });

    it("on 401 refreshes once and retries the request with the new token", async () => {
        let token = "old";
        const { fetchImpl, calls } = fake((url, init) => {
            if (url.endsWith("/auth/refresh")) {
                token = "new";
                return json(200, session("new"));
            }
            return header(init, "Authorization") === `Bearer ${token}` ? json(200, { n: 1 }) : json(401, { code: "UNAUTHENTICATED" });
        });
        const api = createApiClient({ fetchImpl });
        const result = await api.get<{ n: number }>("/api/v1/things");

        expect(result).toEqual({ n: 1 });
        expect(calls.filter((c) => c.url.endsWith("/auth/refresh"))).toHaveLength(1);
    });

    it("sends the X-Requested-With guard header on refresh", async () => {
        const { fetchImpl, calls } = fake(() => json(200, session("t")));
        const api = createApiClient({ fetchImpl });

        await api.restoreSession();

        expect(header(calls[0]!.init, "X-Requested-With")).toBe("XMLHttpRequest");
    });

    it("makes only ONE refresh call when several requests expire together", async () => {
        let refreshes = 0;
        const { fetchImpl } = fake(async (url, init) => {
            if (url.endsWith("/auth/refresh")) {
                refreshes++;
                await new Promise((r) => setTimeout(r, 20));
                return json(200, session("fresh"));
            }
            return header(init, "Authorization") === "Bearer fresh" ? json(200, {}) : json(401, { code: "UNAUTHENTICATED" });
        });
        const api = createApiClient({ fetchImpl });

        await Promise.all([api.get("/a"), api.get("/b"), api.get("/c"), api.get("/d")]);

        expect(refreshes).toBe(1);
    });

    it("when the refresh is refused it signs out and reports the original 401", async () => {
        const onSignedOut = vi.fn();
        const { fetchImpl } = fake((url) =>
            url.endsWith("/auth/refresh") ? json(401, { code: "UNAUTHENTICATED" }) : json(401, { code: "UNAUTHENTICATED" }),
        );
        const api = createApiClient({ fetchImpl, onSignedOut });

        await expect(api.get("/api/v1/things")).rejects.toMatchObject({ status: 401 });

        expect(onSignedOut).toHaveBeenCalledTimes(1);
        expect(api.isSignedIn()).toBe(false);
    });
    
    it("being offline during a refresh does NOT sign the user out", async () => {
        const onSignedOut = vi.fn();
        const { fetchImpl } = fake((url) => {
            if (url.endsWith("/auth/refresh")) throw new TypeError("Failed to fetch");
            return json(401, { code: "UNAUTHENTICATED" });
        });
        const api = createApiClient({ fetchImpl, onSignedOut });

        await expect(api.get("/api/v1/things")).rejects.toBeInstanceOf(NetworkError);

        expect(onSignedOut).not.toHaveBeenCalled();
    });

    it("restoreSession gives null when there is no cookie", async () => {
        const { fetchImpl } = fake(() => json(401, { code: "UNAUTHENTICATED" }));
        const api = createApiClient({ fetchImpl });

        expect(await api.restoreSession()).toBeNull();
        expect(api.isSignedIn()).toBe(false);
    });

    it("the customer client never tries to refresh", async () => {
        const { fetchImpl, calls } = fake(() => json(401, { code: "SESSION_ENDED" }));
        const api = createApiClient({ fetchImpl, staffAuth: false });

        await expect(api.get("/api/v1/customer/bill")).rejects.toMatchObject({ code: "SESSION_ENDED" });

        expect(calls).toHaveLength(1);
    });

    it("turns the backend's problem details into an ApiError with field messages", async () => {
        const { fetchImpl } = fake(() =>
            json(400, {
                status: 400,
                detail: "Request validation failed",
                code: "VALIDATION_FAILED",
                traceId: "abc",
                errors: [{ field: "email", message: "must be a valid email" }],
            }),
        );
        const api = createApiClient({ fetchImpl, staffAuth: false });

        const error = await api.post("/x", { body: {} }).catch((e: unknown) => e);

        expect(error).toBeInstanceOf(ApiError);
        const e = error as ApiError;
        expect(e.status).toBe(400);
        expect(e.code).toBe("VALIDATION_FAILED");
        expect(e.traceId).toBe("abc");
        expect(e.fieldMessage("email")).toBe("must be a valid email");
        expect(e.fieldMessage("name")).toBeUndefined();
    });

    it("copes with an error that is not JSON, and with 204", async () => {
        const { fetchImpl } = fake((url) =>
            url.endsWith("/gone") ? new Response(null, { status: 204 }) : new Response("<html>Bad gateway</html>", { status: 502 }),
        );
        const api = createApiClient({ fetchImpl, staffAuth: false });

        await expect(api.get("/broken")).rejects.toMatchObject({ status: 502, code: "UNKNOWN" });
        await expect(api.delete("/gone")).resolves.toBeUndefined();
    });

    it("builds query strings, skips empty values and sends the Idempotency-Key", async () => {
        const { fetchImpl, calls } = fake(() => json(200, {}));
        const api = createApiClient({ fetchImpl, staffAuth: false });

        await api.post("/api/v1/pay", { query: { page: 2, q: "a b", skip: undefined, none: null }, idempotencyKey: "key-0123456789abcdef", body: { a: 1 } });

        expect(calls[0]!.url).toBe("/api/v1/pay?page=2&q=a+b");
        expect(header(calls[0]!.init, "Idempotency-Key")).toBe("key-0123456789abcdef");
        expect(header(calls[0]!.init, "Content-Type")).toBe("application/json");
    });

    it("logout clears the token even if the server fails", async () => {
        const { fetchImpl } = fake((url) => (url.endsWith("/auth/login") ? json(200, session("t")) : json(500, {})));
        const api = createApiClient({ fetchImpl });
        await api.login("a", "b");

        await expect(api.logout()).rejects.toBeInstanceOf(ApiError);

        expect(api.isSignedIn()).toBe(false);
    });

    it("reachable() is true for any answer and false when offline", async () => {
        const up = createApiClient({ fetchImpl: fake(() => json(401, {})).fetchImpl });
        const down = createApiClient({ fetchImpl: fake(() => { throw new TypeError("x"); }).fetchImpl });

        expect(await up.reachable()).toBe(true);
        expect(await down.reachable()).toBe(false);
    });
});