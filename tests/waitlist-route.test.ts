// @vitest-environment node
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { BFF_KEY_HEADER, CLIENT_IP_HEADER } from "@/lib/upstream-headers";
import { mockHandle } from "@/lib/mock/handler";

const SECRET = `test-${"w".repeat(30)}`;
const valid = { salonName: "Glow Studio", ownerName: "Asha Rao", email: "owner@salon.test", phone: "9876543210", consent: true, website: "", source: "website" };

type Handler = (req: NextRequest) => Promise<Response>;
let GET: Handler;
let POST: Handler;

beforeAll(async () => {
  vi.stubEnv("BFF_SHARED_SECRET", SECRET);
  vi.stubEnv("SESSION_SECRET", "s".repeat(40));
  vi.stubEnv("NEXT_PUBLIC_USE_MOCK", "0");
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "http://api.test/v1");
  const mod = await import("@/app/api/waitlist/route");
  GET = mod.GET as Handler;
  POST = mod.POST as Handler;
});
afterEach(() => vi.unstubAllGlobals());

function upstream(status: number, body: unknown, headers: Record<string, string> = {}) {
  const f = vi.fn().mockImplementation(async () => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } }));
  vi.stubGlobal("fetch", f);
  return f;
}
const post = (body: unknown, headers: Record<string, string> = {}) =>
  POST(new NextRequest("http://localhost/api/waitlist", {
    method: "POST",
    headers: { origin: "http://localhost", host: "localhost", "content-type": "application/json", "x-forwarded-for": "203.0.113.9", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  }));

describe("BFF /api/waitlist", () => {
  it("POST forwards the normalised body with the BFF key and visitor IP", async () => {
    const f = upstream(201, { data: { status: "joined", founding: true, createdAt: "2026-11-13T00:00:00Z" } });
    const res = await post(valid, { "x-trim-client-ip": "6.6.6.6" });
    expect(res.status).toBe(201);
    expect((await res.json()).data.status).toBe("joined");
    const [url, init] = f.mock.calls[0]!;
    expect(url).toBe("http://api.test/v1/waitlist");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({ ...valid, phone: "+919876543210" });
    expect(init.headers[BFF_KEY_HEADER]).toBe(SECRET);
    expect(init.headers[CLIENT_IP_HEADER]).toBe("203.0.113.9");
  });

  it("GET maps to /waitlist/status", async () => {
    const f = upstream(200, { data: { open: true } });
    const res = await GET(new NextRequest("http://localhost/api/waitlist"));
    expect(res.status).toBe(200);
    expect(f.mock.calls[0]![0]).toBe("http://api.test/v1/waitlist/status");
  });

  it("rejects invalid bodies with 422 field details without calling the API", async () => {
    const f = upstream(201, {});
    const res = await post({ ...valid, email: "", consent: false });
    expect(res.status).toBe(422);
    const body = await res.json();
    expect(body.error.code).toBe("VALIDATION_FAILED");
    expect(body.error.details.map((d: { field: string }) => d.field).sort()).toEqual(["consent", "email"]);
    expect(f).not.toHaveBeenCalled();
    expect((await post("{not json")).status).toBe(422);
  });

  it("blocks cross-origin posts", async () => {
    const f = upstream(201, {});
    expect((await post(valid, { origin: "https://evil.test" })).status).toBe(403);
    expect(f).not.toHaveBeenCalled();
  });

  it("swallows honeypot hits with a fake success and never calls the API", async () => {
    const f = upstream(201, {});
    const res = await post({ ...valid, website: "http://spam.test" });
    expect(res.status).toBe(201);
    expect(f).not.toHaveBeenCalled();
  });

  it("passes 409 WAITLIST_CLOSED and 429 Retry-After through", async () => {
    upstream(409, { error: { code: "CONFLICT", message: "closed", reason: "WAITLIST_CLOSED" } });
    const closed = await post(valid);
    expect(closed.status).toBe(409);
    expect((await closed.json()).error.reason).toBe("WAITLIST_CLOSED");

    upstream(429, { error: { code: "RATE_LIMITED", message: "slow" } }, { "Retry-After": "30" });
    const limited = await post(valid);
    expect(limited.status).toBe(429);
    expect(limited.headers.get("retry-after")).toBe("30");
  });

  it("returns 502 when the API is unreachable, and never leaks the secret", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    const res = await post(valid);
    expect(res.status).toBe(502);
    expect(await res.text()).not.toContain(SECRET);
  });
});

describe("registration is closed in waitlist mode", () => {
  it("POST /api/auth/register answers 409 WAITLIST_MODE without calling the API", async () => {
    const f = upstream(201, {});
    const { POST: register } = await import("@/app/api/auth/register/route");
    const res = await register(new NextRequest("http://localhost/api/auth/register", {
      method: "POST", headers: { origin: "http://localhost", host: "localhost", "content-type": "application/json" }, body: "{}",
    }));
    expect(res.status).toBe(409);
    expect((await res.json()).error.reason).toBe("WAITLIST_MODE");
    expect(f).not.toHaveBeenCalled();
  });
});

describe("mock API waitlist", () => {
  const call = (method: string, path: string, body?: unknown) => mockHandle({ method, path, body });
  it("status is open and joins return 201", () => {
    expect(call("GET", "waitlist/status").json).toEqual({ data: { open: true } });
    expect(call("POST", "waitlist", { ...valid }).status).toBe(201);
  });
  it("simulates closed, rate limit and server errors by email", () => {
    const closed = call("POST", "waitlist", { ...valid, email: "closed@x.test" });
    expect(closed.status).toBe(409);
    expect((closed.json as { error: { reason: string } }).error.reason).toBe("WAITLIST_CLOSED");
    const limited = call("POST", "waitlist", { ...valid, email: "ratelimit@x.test" });
    expect(limited.status).toBe(429);
    expect(limited.headers?.["retry-after"]).toBe("30");
    expect(call("POST", "waitlist", { ...valid, email: "servererror@x.test" }).status).toBe(500);
  });
});
