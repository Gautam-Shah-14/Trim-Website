import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { describe, expect, it } from "vitest";
import { ActiveUsersSection } from "@/components/ActiveUsersSection";
import { fillSeries, formatStickiness, type ActiveUsers } from "@/lib/active-users";
import { mockHandle } from "@/lib/mock/handler";

describe("formatStickiness", () => {
  it("is DAU/MAU as a percentage with one decimal", () => {
    expect(formatStickiness(65, 486)).toBe("13.4%");
    expect(formatStickiness(1, 3)).toBe("33.3%");
    expect(formatStickiness(5, 5)).toBe("100.0%");
    expect(formatStickiness(0, 10)).toBe("0.0%");
  });
  it("shows an em dash when MAU is 0", () => expect(formatStickiness(0, 0)).toBe("—"));
});

describe("fillSeries", () => {
  it("returns 30 consecutive days ending at asOf, oldest first, missing days as 0", () => {
    const out = fillSeries([{ day: "2026-11-13", dau: 7 }, { day: "2026-11-01", dau: 3 }], "2026-11-13");
    expect(out).toHaveLength(30);
    expect(out[0]).toEqual({ day: "2026-10-15", dau: 0 });
    expect(out[29]).toEqual({ day: "2026-11-13", dau: 7 });
    expect(out.find((s) => s.day === "2026-11-01")!.dau).toBe(3);
    expect(out.filter((s) => s.dau === 0)).toHaveLength(28);
  });
  it("crosses month ends and ignores days outside the window", () => {
    const out = fillSeries([{ day: "2026-02-28", dau: 4 }, { day: "2025-12-01", dau: 99 }], "2026-03-02", 3);
    expect(out).toEqual([{ day: "2026-02-28", dau: 4 }, { day: "2026-03-01", dau: 0 }, { day: "2026-03-02", dau: 0 }]);
  });
  it("handles an empty series", () => expect(fillSeries([], "2026-11-13").every((s) => s.dau === 0)).toBe(true));
});

const sample: ActiveUsers = {
  asOf: "2026-11-13", dau: 12, wau: 40, mau: 90,
  byRole: { customer: { dau: 10, wau: 33, mau: 80 }, salon_user: { dau: 2, wau: 7, mau: 10 } },
  series: [{ day: "2026-11-12", dau: 9 }, { day: "2026-11-13", dau: 12 }],
};

describe("ActiveUsersSection", () => {
  it("renders nothing when the API omits activeUsers", () => {
    const { container } = render(<ActiveUsersSection />);
    expect(container).toBeEmptyDOMElement();
  });
  it("renders tiles, the split, stickiness and an accessible 30-row table", async () => {
    const { container } = render(<ActiveUsersSection data={sample} />);
    expect(screen.getByText("Daily active users", { selector: "div" })).toBeInTheDocument();
    expect(screen.getByText("Customers 10 · Salon 2")).toBeInTheDocument();
    expect(screen.getByText("13.3%")).toBeInTheDocument();
    const table = screen.getByRole("table", { name: "Daily active users, last 30 days" });
    expect(table.querySelectorAll("tbody tr")).toHaveLength(30);
    expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    expect(await axe(container, { rules: { "color-contrast": { enabled: false } } })).toHaveNoViolations();
  });
  it("shows an em dash for stickiness when MAU is 0", () => {
    render(<ActiveUsersSection data={{ ...sample, dau: 0, mau: 0, series: [] }} />);
    expect(screen.getByText("—")).toBeInTheDocument();
  });
});

describe("mock /admin/stats", () => {
  it("includes a contract-shaped activeUsers fixture with gaps to fill", () => {
    const tok = (mockHandle({ method: "POST", path: "auth/login", body: { identifier: "admin@trim.test", password: "Trim1234" } }).json as { data: { accessToken: string } }).data.accessToken;
    const au = (mockHandle({ method: "GET", path: "admin/stats", accessToken: tok }).json as { data: { activeUsers: ActiveUsers } }).data.activeUsers;
    expect(au.asOf).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(au.series.length).toBeLessThan(30);
    expect(fillSeries(au.series, au.asOf)).toHaveLength(30);
    expect(au.byRole.customer.mau + au.byRole.salon_user.mau).toBe(au.mau);
    expect(au.dau).toBeLessThanOrEqual(au.wau);
    expect(au.wau).toBeLessThanOrEqual(au.mau);
  });
});
