import { vi } from "vitest";

export interface Reply {
  status: number;
  body?: unknown;
}

type Handler = Reply | ((body: unknown, headers: Record<string, string>) => Reply);

/** Stands in for the backend. Keys look like "GET /api/v1/customer/bill". Anything not listed fails the test loudly. */
export function mockApi(routes: Record<string, Handler>) {
  const calls: { key: string; body: unknown; headers: Record<string, string> }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input).split("?")[0];
      const key = `${init?.method ?? "GET"} ${path}`;
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      const headers = (init?.headers ?? {}) as Record<string, string>;
      calls.push({ key, body, headers });
      const handler = routes[key];
      if (!handler) throw new Error(`Unexpected request: ${key}`);
      const reply = typeof handler === "function" ? handler(body, headers) : handler;
      return new Response(reply.body === undefined ? null : JSON.stringify(reply.body), {
        status: reply.status,
        headers: { "Content-Type": "application/json" },
      });
    }),
  );
  return { calls, count: (key: string) => calls.filter((c) => c.key === key).length };
}
