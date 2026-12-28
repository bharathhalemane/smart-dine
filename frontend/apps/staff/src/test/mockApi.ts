import { vi } from "vitest";

export interface Reply {
  status: number;
  body?: unknown;
}

type Handler = Reply | ((body: unknown, headers: Record<string, string>) => Reply);

export const user = { id: "u1", email: "asha@example.com", name: "Asha", emailVerified: true };
export const session = (u = user) => ({ accessToken: "tok", tokenType: "Bearer", expiresInSeconds: 900, user: u });

/**
 * Stands in for the backend. Keys look like "POST /api/v1/auth/login". Anything not listed fails the test loudly,
 * so a screen that calls an endpoint we did not expect is caught.
 */
export function mockApi(routes: Record<string, Handler>) {
  const calls: { key: string; body: unknown; url: string }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input).split("?")[0];
      const key = `${init?.method ?? "GET"} ${path}`;
      const body = typeof init?.body === "string" ? JSON.parse(init.body) : undefined; // a photo upload sends a File, not JSON
      calls.push({ key, body, url: String(input) });
      const handler = routes[key];
      if (!handler) throw new Error(`Unexpected request: ${key}`);
      const reply = typeof handler === "function" ? handler(body, (init?.headers ?? {}) as Record<string, string>) : handler;
      return new Response(reply.body === undefined ? null : JSON.stringify(reply.body), {
        status: reply.status,
        headers: { "Content-Type": "application/json" },
      });
    }),
  );
  return { calls, count: (key: string) => calls.filter((c) => c.key === key).length };
}

export const noSession: Reply = { status: 401, body: { code: "UNAUTHENTICATED", detail: "Not signed in" } };

export const hotelA = { id: "h1", slug: "spice-garden", name: "Spice Garden", address: "12 MG Road", timezone: "Asia/Kolkata", currency: "INR", status: "ACTIVE", createdAt: "2026-11-01T10:00:00Z" };
export const hotelB = { ...hotelA, id: "h2", slug: "cafe-blue", name: "Cafe Blue", address: null };
