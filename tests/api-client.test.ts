import { describe, expect, it, vi } from "vitest";
import { ApiError, api, apiRaw, errorMessage } from "@/lib/api-client";

const res = (status: number, body: unknown) =>
  new Response(body === null ? null : JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const fail = (p: Promise<unknown>) => p.then(() => { throw new Error("expected failure"); }, (e: unknown) => e as ApiError);
const asFetch = (f: unknown) => f as unknown as typeof fetch;

describe("api client", () => {
  it("unwraps the {data} envelope and calls the same-origin proxy", async () => {
    const f = vi.fn().mockResolvedValue(res(200, { data: [{ code: "starter" }] }));
    const out = await api<{ code: string }[]>("plans", { fetchImpl: asFetch(f) });
    expect(out).toEqual([{ code: "starter" }]);
    expect(f.mock.calls[0]![0]).toBe("/api/proxy/plans");
    expect(f.mock.calls[0]![1].credentials).toBe("same-origin");
  });
  it("keeps meta for paged responses", async () => {
    const f = vi.fn().mockResolvedValue(res(200, { data: [], meta: { nextCursor: "abc" } }));
    expect((await apiRaw("x", { fetchImpl: asFetch(f) })).meta?.nextCursor).toBe("abc");
  });
  it("sends JSON body and Idempotency-Key", async () => {
    const f = vi.fn().mockResolvedValue(res(200, { data: {} }));
    await api("salons/1/subscription/checkout", { method: "POST", body: { planCode: "pro" }, idempotencyKey: "k-1", fetchImpl: asFetch(f) });
    const init = f.mock.calls[0]![1];
    expect(init.method).toBe("POST");
    expect(init.body).toBe('{"planCode":"pro"}');
    expect(init.headers["Idempotency-Key"]).toBe("k-1");
    expect(init.headers["Content-Type"]).toBe("application/json");
  });
  it("throws ApiError with code, status and field details from the {error} envelope", async () => {
    const f = vi.fn().mockResolvedValue(res(422, { error: { code: "VALIDATION_FAILED", message: "Bad", details: [{ field: "email", issue: "taken" }] } }));
    const err = await fail(api("x", { fetchImpl: asFetch(f) }));
    expect(err).toBeInstanceOf(ApiError);
    expect(err.code).toBe("VALIDATION_FAILED");
    expect(err.status).toBe(422);
    expect(err.details[0]).toEqual({ field: "email", issue: "taken" });
    expect(errorMessage(err)).toBe("Bad");
  });
  it("handles non-JSON error bodies and network failures", async () => {
    const f = vi.fn().mockResolvedValue(new Response("<html>", { status: 502 }));
    const e1 = await fail(api("x", { fetchImpl: asFetch(f) }));
    expect(e1.status).toBe(502);
    const e2 = await fail(api("x", { fetchImpl: asFetch(vi.fn().mockRejectedValue(new TypeError("fail"))) }));
    expect(e2.code).toBe("NETWORK");
  });
  it("supports 204 responses", async () => {
    const f = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    expect(await api("x", { method: "POST", fetchImpl: asFetch(f) })).toBeNull();
  });
});
