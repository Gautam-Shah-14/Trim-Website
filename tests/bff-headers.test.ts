// @vitest-environment node
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { BFF_KEY_HEADER, CLIENT_IP_HEADER, buildUpstreamHeaders, stripTrimHeaders, validIp, visitorIp } from "@/lib/upstream-headers";

// Test-only value, generated at runtime so no secret-like literal is committed.
const SECRET = `test-${"k".repeat(30)}`;

describe("validIp", () => {
  it.each(["203.0.113.7", "2001:db8::1", "::1"])("accepts %s", (ip) => expect(validIp(ip)).toBe(ip));
  it.each(["", "  ", "not-an-ip", "999.1.1.1", "1.2.3.4:8080", "1.2.3.4, 5.6.7.8", "<script>", "203.0.113.7\r\nX-Evil: 1"])("rejects %j", (ip) => expect(validIp(ip)).toBeNull());
  it("trims whitespace", () => expect(validIp(" 203.0.113.7 ")).toBe("203.0.113.7"));
});

describe("visitorIp", () => {
  const h = (o: Record<string, string>) => new Headers(o);
  it("uses the first x-forwarded-for entry", () => expect(visitorIp(h({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }))).toBe("203.0.113.7"));
  it("falls back to x-real-ip", () => expect(visitorIp(h({ "x-real-ip": "198.51.100.9" }))).toBe("198.51.100.9"));
  it("falls back to x-real-ip when the first forwarded entry is invalid", () => {
    expect(visitorIp(h({ "x-forwarded-for": "garbage, 10.0.0.1", "x-real-ip": "198.51.100.9" }))).toBe("198.51.100.9");
  });
  it("supports IPv6", () => expect(visitorIp(h({ "x-forwarded-for": "2001:db8::1" }))).toBe("2001:db8::1"));
  it("returns undefined when nothing valid is present", () => {
    expect(visitorIp(h({}))).toBeUndefined();
    expect(visitorIp(h({ "x-forwarded-for": "nope", "x-real-ip": "also-nope" }))).toBeUndefined();
  });
  it("ignores a client-supplied X-Trim-Client-IP", () => {
    expect(visitorIp(h({ "x-trim-client-ip": "6.6.6.6" }))).toBeUndefined();
    expect(visitorIp(h({ "x-trim-client-ip": "6.6.6.6", "x-forwarded-for": "203.0.113.7" }))).toBe("203.0.113.7");
  });
});

describe("stripTrimHeaders", () => {
  it("removes every x-trim-* header in any case and keeps the rest", () => {
    const out = stripTrimHeaders(new Headers({ "X-Trim-BFF-Key": "x", "x-trim-client-ip": "1.1.1.1", "X-TRIM-Other": "y", Accept: "a/b", Cookie: "c=1" }));
    expect([...out.keys()].sort()).toEqual(["accept", "cookie"]);
  });
});

describe("buildUpstreamHeaders", () => {
  it("always carries the BFF key, and the client IP when valid", () => {
    const h = buildUpstreamHeaders({ hasBody: false, ip: "203.0.113.7", bffSecret: SECRET });
    expect(h[BFF_KEY_HEADER]).toBe(SECRET);
    expect(h[CLIENT_IP_HEADER]).toBe("203.0.113.7");
    expect(h.Authorization).toBeUndefined();
  });
  it("omits the client IP header when the IP is invalid or missing", () => {
    expect(CLIENT_IP_HEADER in buildUpstreamHeaders({ hasBody: false, ip: "bogus", bffSecret: SECRET })).toBe(false);
    expect(CLIENT_IP_HEADER in buildUpstreamHeaders({ hasBody: false, bffSecret: SECRET })).toBe(false);
  });
  it("adds auth, body and idempotency headers when given", () => {
    const h = buildUpstreamHeaders({ hasBody: true, accessToken: "tok", idempotencyKey: "k1", bffSecret: SECRET });
    expect(h).toMatchObject({ Authorization: "Bearer tok", "Content-Type": "application/json", "Idempotency-Key": "k1" });
  });
});

describe("proxy route end to end (fetch mocked)", () => {
  type Handler = (req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) => Promise<Response>;
  let GET: Handler;
  let POST: Handler;

  beforeAll(async () => {
    vi.stubEnv("BFF_SHARED_SECRET", SECRET);
    vi.stubEnv("SESSION_SECRET", "s".repeat(40));
    vi.stubEnv("NEXT_PUBLIC_USE_MOCK", "0");
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "http://api.test/v1");
    const mod = await import("@/app/api/proxy/[...path]/route");
    GET = mod.GET as Handler;
    POST = mod.POST as Handler;
  });
  afterEach(() => vi.unstubAllGlobals());

  const mockFetch = () => {
    const f = vi.fn().mockImplementation(async () => new Response(JSON.stringify({ data: [] }), { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", f);
    return f;
  };
  const sentHeaders = (f: ReturnType<typeof vi.fn>) => f.mock.calls[0]![1].headers as Record<string, string>;
  const ctx = (path: string[]) => ({ params: Promise.resolve({ path }) });

  it("sends the BFF key and the visitor IP, and never forwards X-Forwarded-For", async () => {
    const f = mockFetch();
    await GET(new NextRequest("http://localhost/api/proxy/plans", { headers: { "x-forwarded-for": "203.0.113.7, 10.1.1.1" } }), ctx(["plans"]));
    expect(f.mock.calls[0]![0]).toBe("http://api.test/v1/plans");
    const h = sentHeaders(f);
    expect(h[BFF_KEY_HEADER]).toBe(SECRET);
    expect(h[CLIENT_IP_HEADER]).toBe("203.0.113.7");
    expect(Object.keys(h).map((k) => k.toLowerCase())).not.toContain("x-forwarded-for");
  });
  it("replaces a spoofed X-Trim-Client-IP and ignores a spoofed X-Trim-BFF-Key", async () => {
    const f = mockFetch();
    await GET(
      new NextRequest("http://localhost/api/proxy/plans", { headers: { "x-trim-client-ip": "6.6.6.6", "x-trim-bff-key": "attacker", "x-real-ip": "198.51.100.9" } }),
      ctx(["plans"]),
    );
    const h = sentHeaders(f);
    expect(h[CLIENT_IP_HEADER]).toBe("198.51.100.9");
    expect(h[BFF_KEY_HEADER]).toBe(SECRET);
    expect(JSON.stringify(h)).not.toContain("6.6.6.6");
    expect(JSON.stringify(h)).not.toContain("attacker");
  });
  it("omits X-Trim-Client-IP when the visitor IP is missing or invalid, but still sends the key", async () => {
    const f = mockFetch();
    await GET(new NextRequest("http://localhost/api/proxy/plans", { headers: { "x-forwarded-for": "not-an-ip", "x-trim-client-ip": "6.6.6.6" } }), ctx(["plans"]));
    const h = sentHeaders(f);
    expect(CLIENT_IP_HEADER in h).toBe(false);
    expect(h[BFF_KEY_HEADER]).toBe(SECRET);
  });
  it("applies to writes too and keeps the allow-list", async () => {
    const f = mockFetch();
    await POST(
      new NextRequest("http://localhost/api/proxy/contact", {
        method: "POST",
        headers: { origin: "http://localhost", host: "localhost", "content-type": "application/json", "x-forwarded-for": "203.0.113.50" },
        body: JSON.stringify({ name: "Nia", email: "n@x.co", message: "hello there", website: "" }),
      }),
      ctx(["contact"]),
    );
    expect(sentHeaders(f)[CLIENT_IP_HEADER]).toBe("203.0.113.50");
    const blocked = await GET(new NextRequest("http://localhost/api/proxy/auth/login"), ctx(["auth", "login"]));
    expect(blocked.status).toBe(404);
  });
  it("never puts the secret in a response body or header", async () => {
    mockFetch();
    const res = await GET(new NextRequest("http://localhost/api/proxy/plans"), ctx(["plans"]));
    expect(await res.text()).not.toContain(SECRET);
    expect(JSON.stringify([...res.headers.entries()])).not.toContain(SECRET);
  });
});
