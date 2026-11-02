import { describe, expect, it } from "vitest";
import { isCheckoutConfirmed, pollSubscription } from "@/lib/razorpay";
import type { Subscription } from "@/lib/types";

const sub = (over: Partial<Subscription>): Subscription => ({
  planCode: "pro", interval: "monthly", status: "trialing", trialEndsAt: null, currentPeriodEnd: null, compUntil: null, cancelAtPeriodEnd: false, ...over,
});

describe("checkout confirmation (server is the source of truth)", () => {
  const target = { planCode: "pro", interval: "monthly" as const };
  it("is confirmed only when active on the chosen plan and interval", () => {
    expect(isCheckoutConfirmed(sub({ status: "active" }), target)).toBe(true);
    expect(isCheckoutConfirmed(sub({ status: "trialing" }), target)).toBe(false);
    expect(isCheckoutConfirmed(sub({ status: "active", planCode: "starter" }), target)).toBe(false);
    expect(isCheckoutConfirmed(sub({ status: "active", interval: "annual" }), target)).toBe(false);
  });
});

describe("pollSubscription", () => {
  it("polls until done", async () => {
    const seq = [sub({}), sub({}), sub({ status: "active" })];
    let i = 0;
    const out = await pollSubscription(async () => seq[i++]!, (s) => s.status === "active", { sleep: async () => undefined });
    expect(out?.status).toBe("active");
    expect(i).toBe(3);
  });
  it("tolerates transient errors", async () => {
    let i = 0;
    const out = await pollSubscription(
      async () => {
        if (i++ === 0) throw new Error("net");
        return sub({ status: "active" });
      },
      (s) => s.status === "active",
      { sleep: async () => undefined },
    );
    expect(out?.status).toBe("active");
  });
  it("returns null on timeout", async () => {
    let t = 0;
    const out = await pollSubscription(async () => sub({}), (s) => s.status === "active", {
      intervalMs: 1000, timeoutMs: 5000, now: () => t, sleep: async (ms) => { t += ms; },
    });
    expect(out).toBeNull();
  });
  it("stops when aborted", async () => {
    const ac = new AbortController();
    ac.abort();
    expect(await pollSubscription(async () => sub({ status: "active" }), () => true, { signal: ac.signal })).toBeNull();
  });
});
