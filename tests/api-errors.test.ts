import { describe, expect, it, vi } from "vitest";
import { ApiError, api, backoffDelayMs, errorMessage, parseRetryAfter } from "@/lib/api-client";

const json = (status: number, body: unknown, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...extra } });
const asFetch = (f: unknown) => f as unknown as typeof fetch;
const fail = (p: Promise<unknown>) =>
  p.then(() => { throw new Error("expected failure"); }, (e: unknown) => e as ApiError);
const rl = (retry: string) => json(429, { error: { code: "RATE_LIMITED", message: "slow down" } }, { "Retry-After": retry });

describe("429 handling", () => {
  it("parses Retry-After seconds and HTTP dates", () => {
    expect(parseRetryAfter("7")).toBe(7);
    expect(parseRetryAfter("Wed, 21 Oct 2026 07:28:10 GMT", Date.parse("Wed, 21 Oct 2026 07:28:00 GMT"))).toBe(10);
    expect(parseRetryAfter(null)).toBeNull();
    expect(parseRetryAfter("soon")).toBeNull();
  });
  it("backoff honours Retry-After as a floor and adds jitter of at most 25 percent", () => {
    expect(backoffDelayMs(0, 4, () => 0)).toBe(4000);
    expect(backoffDelayMs(0, 4, () => 1)).toBe(5000);
    expect(backoffDelayMs(0, null, () => 0.5)).toBe(500);
    expect(backoffDelayMs(3, null, () => 0.5)).toBe(4000);
    expect(backoffDelayMs(10, null, () => 0.5)).toBe(8000);
  });
  it("GET retries a 429 using Retry-After and then succeeds", async () => {
    const f = vi.fn().mockResolvedValueOnce(rl("2")).mockResolvedValueOnce(json(200, { data: { ok: 1 } }));
    const sleeps: number[] = [];
    const out = await api("plans", { fetchImpl: asFetch(f), sleep: async (ms) => { sleeps.push(ms); }, random: () => 0.5 });
    expect(out).toEqual({ ok: 1 });
    expect(f).toHaveBeenCalledTimes(2);
    expect(sleeps).toEqual([2000]);
  });
  it("GET gives up after the retry budget and exposes retryAfterSec", async () => {
    const f = vi.fn().mockImplementation(async () => rl("3"));
    const err = await fail(api("plans", { fetchImpl: asFetch(f), sleep: async () => undefined }));
    expect(f).toHaveBeenCalledTimes(3);
    expect(err.code).toBe("RATE_LIMITED");
    expect(err.retryAfterSec).toBe(3);
    expect(errorMessage(err)).toMatch(/wait 3 seconds/);
  });
  it("never auto-retries writes", async () => {
    const f = vi.fn().mockImplementation(async () => rl("1"));
    await fail(api("contact", { method: "POST", body: {}, fetchImpl: asFetch(f), sleep: async () => undefined }));
    expect(f).toHaveBeenCalledTimes(1);
  });
});

describe("generic error codes", () => {
  const mk = (status: number, error: object) => fail(api("x", { fetchImpl: asFetch(vi.fn().mockImplementation(async () => json(status, { error }))), sleep: async () => undefined }));
  it("maps reasons and codes to friendly copy", async () => {
    expect(errorMessage(await mk(409, { code: "CONFLICT", message: "raw", reason: "ALREADY_SUBSCRIBED" }))).toMatch(/already have an active subscription/);
    expect(errorMessage(await mk(403, { code: "FORBIDDEN", message: "x" }))).toMatch(/permission/);
    expect(errorMessage(await mk(403, { code: "SUBSCRIPTION_INACTIVE", message: "x" }))).toMatch(/read-only/);
    expect(errorMessage(await mk(500, { code: "INTERNAL", message: "boom" }))).toMatch(/our side/);
  });
  it("keeps object-shaped details (PLAN_LIMIT) separate from field issues", async () => {
    const limit = await mk(403, { code: "PLAN_LIMIT", message: "Upgrade needed", details: { limit: 3 } });
    expect(limit.info).toEqual({ limit: 3 });
    expect(limit.details).toEqual([]);
    expect(errorMessage(limit)).toBe("Upgrade needed");
  });
  it("explains an account lock", async () => {
    const locked = await mk(429, { code: "RATE_LIMITED", message: "locked", details: { lockedUntil: "2026-11-06T10:15:00.000Z" } });
    expect(errorMessage(locked)).toMatch(/Too many attempts/);
  });
});
