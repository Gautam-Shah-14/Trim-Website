import { describe, expect, it } from "vitest";
import {
  DEFAULT_PLANS, annualSavingsPaise, buildComparison, formatINR, monthlyEquivalentPaise, planCardModel, priceFor, sortActivePlans,
} from "@/lib/pricing";

const [starter, pro] = DEFAULT_PLANS;

describe("pricing", () => {
  it("seed prices match the spec", () => {
    expect(priceFor(starter!, "monthly")).toBe(59900);
    expect(priceFor(starter!, "annual")).toBe(599900);
    expect(priceFor(pro!, "monthly")).toBe(129900);
    expect(priceFor(pro!, "annual")).toBe(1299900);
  });
  it("formats INR with Indian grouping", () => {
    expect(formatINR(59900)).toBe("₹599");
    expect(formatINR(1299900)).toBe("₹12,999");
    expect(formatINR(10_000_000)).toBe("₹1,00,000");
    expect(formatINR(59950)).toBe("₹599.50");
  });
  it("toggle: monthly card shows monthly price and no note", () => {
    const m = planCardModel(pro!, "monthly");
    expect(m.priceLabel).toBe("₹1,299");
    expect(m.perLabel).toBe("per month");
    expect(m.note).toBeNull();
  });
  it("toggle: annual card shows annual price, equivalent and savings", () => {
    const m = planCardModel(starter!, "annual");
    expect(m.priceLabel).toBe("₹5,999");
    expect(m.perLabel).toBe("per year");
    expect(m.note).toContain("₹500");
    expect(m.note).toContain(formatINR(annualSavingsPaise(starter!)));
  });
  it("computes savings and monthly equivalent", () => {
    expect(annualSavingsPaise(starter!)).toBe(59900 * 12 - 599900);
    expect(monthlyEquivalentPaise(pro!)).toBe(108300);
    expect(annualSavingsPaise({ ...starter!, priceAnnualPaise: 10_000_000 })).toBe(0);
  });
  it("sorts cheapest first and hides inactive plans", () => {
    const out = sortActivePlans([pro!, { ...starter!, isActive: false }, { ...starter!, code: "x", priceMonthlyPaise: 1 }]);
    expect(out.map((p) => p.code)).toEqual(["x", "pro"]);
  });
  it("comparison table has one value per plan and shows unlimited staff", () => {
    const rows = buildComparison(DEFAULT_PLANS);
    for (const r of rows) expect(r.values).toHaveLength(2);
    expect(rows.find((r) => r.label === "Staff accounts")!.values).toEqual(["3 staff", "Unlimited staff"]);
    expect(rows.find((r) => r.label === "Windows desktop app")!.values).toEqual([false, true]);
  });
});
