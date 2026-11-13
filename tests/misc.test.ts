import { describe, expect, it, vi } from "vitest";
import { parseDownloads, safeDownloadUrl } from "@/lib/downloads";
import { parsePublicEnv, parseServerEnv } from "@/lib/env";
import { mockHandle } from "@/lib/mock/handler";
import { POLICIES } from "@/content/policies";
import { LEGAL_LINKS, LEGAL_REDIRECTS } from "@/lib/legal";
import { SITE } from "@/lib/site";
import nextConfig from "../next.config";

type Login = { data: { accessToken: string; user: { role: string }; memberships: { salonStatus: string; readOnly: boolean }[] } };
const login = (email: string) => (mockHandle({ method: "POST", path: "auth/login", body: { identifier: email, password: "Trim1234" } }).json as Login).data;
const tokenOf = (email: string) => login(email).accessToken;
const call = (method: string, path: string, accessToken?: string, body?: unknown) => mockHandle({ method, path, accessToken, body });

describe("downloads manifest", () => {
  it("only allows https or same-site urls", () => {
    expect(safeDownloadUrl("https://cdn.example.com/a.apk")).toBe("https://cdn.example.com/a.apk");
    expect(safeDownloadUrl("/files/a.apk")).toBe("/files/a.apk");
    expect(safeDownloadUrl("javascript:alert(1)")).toBeNull();
    expect(safeDownloadUrl("http://insecure.example.com/a.apk")).toBeNull();
    expect(safeDownloadUrl("//evil.com/a")).toBeNull();
    expect(safeDownloadUrl(null)).toBeNull();
  });
  it("parses a manifest with missing entries", () => {
    const m = parseDownloads({ salonApk: { url: "https://x.test/s.apk", version: "1.0.0" } });
    expect(m?.salonApk.url).toBe("https://x.test/s.apk");
    expect(m?.customerApk.url).toBeNull();
    expect(parseDownloads("nope")).toBeNull();
  });
});

describe("env validation", () => {
  it("applies public defaults and rejects bad values", () => {
    expect(parsePublicEnv({}).NEXT_PUBLIC_USE_MOCK).toBe("0");
    expect(() => parsePublicEnv({ NEXT_PUBLIC_SITE_URL: "not a url" })).toThrow(/Invalid public environment/);
    expect(() => parsePublicEnv({ NEXT_PUBLIC_USE_MOCK: "yes" })).toThrow();
  });
  it("requires a strong session secret in production only", () => {
    expect(() => parseServerEnv({}, true)).toThrow(/SESSION_SECRET/);
    expect(() => parseServerEnv({ SESSION_SECRET: "short" }, true)).toThrow();
    expect(() => parseServerEnv({ SESSION_SECRET: "x".repeat(32) }, true)).toThrow(/BFF_SHARED_SECRET/);
    expect(() => parseServerEnv({ SESSION_SECRET: "x".repeat(32), BFF_SHARED_SECRET: "y".repeat(23) }, true)).toThrow(/at least 24/);
    const prod = parseServerEnv({ SESSION_SECRET: "x".repeat(32), BFF_SHARED_SECRET: "y".repeat(24) }, true);
    expect(prod.COOKIE_SECURE).toBe("1");
    const dev = parseServerEnv({}, false);
    expect(dev.SESSION_SECRET.length).toBeGreaterThanOrEqual(32);
    expect(dev.BFF_SHARED_SECRET.length).toBeGreaterThanOrEqual(24);
    expect(parseServerEnv({}, false).BFF_SHARED_SECRET).not.toBe(dev.BFF_SHARED_SECRET); // random per call, never a literal
  });
});

describe("mock API follows the contract shapes (openapi.yaml)", () => {
  it("login returns AuthResult with user.role and rich memberships", () => {
    const d = login("owner@trim.test");
    expect(d.user.role).toBe("salon_user");
    expect(d.user).not.toHaveProperty("platformRole");
    expect(d.memberships[0]).toMatchObject({ salonStatus: "approved", readOnly: false });
  });
  it("GET /me returns {user, memberships}", () => {
    const me = (call("GET", "me", tokenOf("owner@trim.test")).json as { data: { user: { role: string }; memberships: unknown[] } }).data;
    expect(me.user.role).toBe("salon_user");
    expect(me.memberships).toHaveLength(1);
  });
  it("register-owner returns AuthResult and honours inviteCode (must exist, single use)", () => {
    const agent = tokenOf("agent@trim.test");
    const inv = (call("POST", "sales/leads/l1/invite", agent, {}).json as { data: { code: string; url: string; expiresAt: string } }).data;
    expect(Object.keys(inv).sort()).toEqual(["code", "expiresAt", "url"]);
    const body = (email: string, inviteCode: string) => ({ fullName: "New Owner", phone: "+919800000099", email, password: "Passw0rd1", salon: { name: "New Salon", city: "Pune" }, inviteCode });
    expect(call("POST", "auth/register-owner", undefined, body("bad@x.test", "nope")).status).toBe(422);
    const ok = call("POST", "auth/register-owner", undefined, body("good@x.test", inv.code));
    expect(ok.status).toBe(201);
    const data = (ok.json as { data: { accessToken: string; salon: { status: string } } }).data;
    expect(data.accessToken).toBeTruthy();
    expect(data.salon.status).toBe("pending");
    expect(call("POST", "auth/register-owner", undefined, body("again@x.test", inv.code)).status).toBe(422);
  });
  it("pipeline and stats use the documented shapes; agents only see their own leads", () => {
    const pl = (call("GET", "sales/pipeline", tokenOf("agent@trim.test")).json as { data: { stages: { stage: string }[]; total: number } }).data;
    expect(pl.stages.map((s) => s.stage)).toEqual(["new", "contacted", "trial", "subscribed", "lost"]);
    const adminPl = (call("GET", "sales/pipeline", tokenOf("admin@trim.test")).json as { data: { total: number } }).data;
    expect(adminPl.total).toBeGreaterThan(pl.total);
    const st = (call("GET", "admin/stats", tokenOf("admin@trim.test")).json as { data: Record<string, unknown> }).data;
    expect(st).toMatchObject({ salons: { total: expect.any(Number) }, subscriptions: { active: expect.any(Number), troubled: expect.any(Number) }, newContactMessages: expect.any(Number) });
  });
  it("admin salons carry subscription and owner objects", () => {
    const list = (mockHandle({ method: "GET", path: "admin/salons", query: "status=pending", accessToken: tokenOf("admin@trim.test") }).json as { data: { owner: object; subscription: object }[] }).data;
    expect(list.length).toBeGreaterThan(0);
    expect(list[0]).toHaveProperty("owner");
    expect(list[0]).toHaveProperty("subscription");
  });
  it("serves plans and enforces auth and roles", () => {
    expect((call("GET", "plans").json as { data: unknown[] }).data).toHaveLength(2);
    expect(call("GET", "admin/stats").status).toBe(401);
    expect(call("GET", "admin/stats", tokenOf("owner@trim.test")).status).toBe(403);
    expect(call("POST", "auth/login", undefined, { identifier: "owner@trim.test", password: "bad" }).status).toBe(401);
  });
  it("subscription activates only after polling; then checkout is 409 ALREADY_SUBSCRIBED and cancel returns the view", () => {
    const tok = tokenOf("owner@trim.test");
    call("POST", "salons/s-glow/subscription/checkout", tok, { planCode: "starter", interval: "annual" });
    const status = () => (call("GET", "salons/s-glow/subscription", tok).json as { data: { status: string } }).data.status;
    expect(status()).toBe("trialing");
    expect(status()).toBe("active");
    const again = call("POST", "salons/s-glow/subscription/checkout", tok, { planCode: "pro", interval: "monthly" });
    expect(again.status).toBe(409);
    expect((again.json as { error: { reason: string } }).error.reason).toBe("ALREADY_SUBSCRIBED");
    const cancel = call("POST", "salons/s-glow/subscription/cancel", tok, {});
    expect((cancel.json as { data: { cancelAtPeriodEnd: boolean; usage: object } }).data.cancelAtPeriodEnd).toBe(true);
  });
  it("rate-limits the contact form with 429 and Retry-After", () => {
    let last: { status: number; headers?: Record<string, string> } = { status: 0 };
    for (let i = 0; i < 8; i++) last = call("POST", "contact", undefined, { name: "Nia", email: "a@b.co", message: "hello there" });
    expect(last.status).toBe(429);
    expect(last.headers?.["retry-after"]).toBe("20");
  });
});

describe("copy and legal wording", () => {
  const all = JSON.stringify(POLICIES) + JSON.stringify(SITE);
  it("never names an individual, a proprietorship or a registered company, and states the GST position", () => {
    // Banned wording is assembled from fragments so the repo never contains it as a literal.
    const banned = new RegExp(["gau" + "tam", "sole prop" + "rietor", "trading" + " as", "pvt\\.? ?ltd", "private limited", "LLP", "registered company"].join("|"), "i");
    expect(all).not.toMatch(banned);
    expect(all).toMatch(/not GST-registered/);
    expect(SITE.byline).toBe("Trim by TokenBurners");
  });
  it("hosts only the four short Trim notices; terms, privacy and cookies are not hosted", () => {
    expect(POLICIES.map((p) => p.slug).sort()).toEqual(["ai-suggestions", "payments", "refund-cancellation", "reviews"]);
  });
  it("legal links point at the TokenBurners pages from one constant", () => {
    expect(LEGAL_LINKS.privacy.url).toBe("https://tokenburners.co.in/legal/privacy-policy");
    expect(LEGAL_LINKS.terms.url).toBe("https://tokenburners.co.in/legal/terms-of-use");
    expect(LEGAL_LINKS.cookies.url).toBe("https://tokenburners.co.in/legal/cookies-notice");
  });
  it("old Trim legal routes are permanent redirects to those pages", async () => {
    const redirects = (await nextConfig.redirects!()).filter((r) => r.source.startsWith("/legal/"));
    expect(redirects).toHaveLength(3);
    for (const r of LEGAL_REDIRECTS) expect(redirects).toContainEqual({ ...r, permanent: true });
    expect(redirects.map((r) => r.source).sort()).toEqual(["/legal/cookies", "/legal/privacy", "/legal/terms"]);
  });
  it("pre-launch: /register temporarily redirects to /waitlist; launch flag 0 removes it", async () => {
    const all = await nextConfig.redirects!();
    expect(all).toContainEqual({ source: "/register", destination: "/waitlist", permanent: false });
    vi.stubEnv("NEXT_PUBLIC_WAITLIST_MODE", "0");
    try {
      expect((await nextConfig.redirects!()).some((r) => r.source === "/register")).toBe(false);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
