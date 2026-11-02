import { describe, expect, it } from "vitest";
import { parseDownloads, safeDownloadUrl } from "@/lib/downloads";
import { parsePublicEnv, parseServerEnv } from "@/lib/env";
import { mockHandle } from "@/lib/mock/handler";
import { POLICIES } from "@/content/policies";

type Login = { data: { accessToken: string } };
const loginOwner = () =>
  (mockHandle({ method: "POST", path: "auth/login", body: { identifier: "owner@trim.test", password: "Trim1234" } }).json as Login).data.accessToken;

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
    expect(parseServerEnv({ SESSION_SECRET: "x".repeat(32) }, true).COOKIE_SECURE).toBe("1");
    expect(parseServerEnv({}, false).SESSION_SECRET.length).toBeGreaterThanOrEqual(32);
  });
});

describe("mock API", () => {
  it("serves plans and enforces auth and roles", () => {
    expect((mockHandle({ method: "GET", path: "plans" }).json as { data: unknown[] }).data).toHaveLength(2);
    expect(mockHandle({ method: "GET", path: "admin/stats" }).status).toBe(401);
    expect(mockHandle({ method: "GET", path: "admin/stats", accessToken: loginOwner() }).status).toBe(403);
    expect(mockHandle({ method: "POST", path: "auth/login", body: { identifier: "owner@trim.test", password: "bad" } }).status).toBe(401);
  });
  it("activates a subscription only after polling (not on checkout)", () => {
    const tok = loginOwner();
    mockHandle({ method: "POST", path: "salons/s-glow/subscription/checkout", accessToken: tok, body: { planCode: "starter", interval: "annual" } });
    const get = () => (mockHandle({ method: "GET", path: "salons/s-glow/subscription", accessToken: tok }).json as { data: { status: string } }).data.status;
    expect(get()).toBe("trialing");
    expect(get()).toBe("active");
  });
  it("rejects contact honeypot", () => {
    expect(mockHandle({ method: "POST", path: "contact", body: { website: "x" } }).status).toBe(422);
  });
});

describe("policy copy", () => {
  const all = JSON.stringify(POLICIES);
  it("never claims a registered company and states the GST position", () => {
    expect(all).not.toMatch(/pvt\.? ?ltd|private limited|LLP|registered company/i);
    expect(all).toMatch(/not GST-registered/);
    expect(all).toMatch(/sole proprietor/);
  });
  it("covers the seven required pages", () => {
    expect(POLICIES.map((p) => p.slug).sort()).toEqual(["ai-suggestions", "cookies", "payments", "privacy", "refund-cancellation", "reviews", "terms"]);
  });
  it("privacy policy states face photos are not uploaded", () => {
    expect(POLICIES.find((p) => p.slug === "privacy")!.sections[0]!.p![0]).toMatch(/not uploaded/);
  });
});
