import type { Interval, Plan } from "./types";

/** Seed prices from the spec (paise). Used as the SSG/offline fallback; GET /plans overrides. */
export const DEFAULT_PLANS: Plan[] = [
  {
    code: "starter",
    name: "Starter",
    priceMonthlyPaise: 59900,
    priceAnnualPaise: 599900,
    maxBranches: 1,
    maxStaff: 3,
    customRoles: false,
    desktopAccess: false,
    analyticsLevel: "basic",
    csvExport: false,
    billTemplates: false,
    isActive: true,
  },
  {
    code: "pro",
    name: "Pro",
    priceMonthlyPaise: 129900,
    priceAnnualPaise: 1299900,
    maxBranches: 3,
    maxStaff: null,
    customRoles: true,
    desktopAccess: true,
    analyticsLevel: "full",
    csvExport: true,
    billTemplates: true,
    isActive: true,
  },
];

/** Formats integer paise as Indian-grouped rupees, e.g. 129900 -> "₹1,299". */
export function formatINR(paise: number): string {
  const hasFraction = paise % 100 !== 0;
  return (
    "₹" +
    (paise / 100).toLocaleString("en-IN", {
      minimumFractionDigits: hasFraction ? 2 : 0,
      maximumFractionDigits: 2,
    })
  );
}

export function priceFor(plan: Plan, interval: Interval): number {
  return interval === "annual" ? plan.priceAnnualPaise : plan.priceMonthlyPaise;
}

/** Annual price spread over 12 months, rounded to the nearest rupee. */
export function monthlyEquivalentPaise(plan: Plan): number {
  return Math.round(plan.priceAnnualPaise / 12 / 100) * 100;
}

/** Paise saved by paying annually vs 12 monthly payments (never negative). */
export function annualSavingsPaise(plan: Plan): number {
  return Math.max(0, plan.priceMonthlyPaise * 12 - plan.priceAnnualPaise);
}

export function intervalLabel(interval: Interval): string {
  return interval === "annual" ? "per year" : "per month";
}

export function limitLabel(value: number | null, noun: string): string {
  return value === null ? `Unlimited ${noun}` : `${value} ${noun}`;
}

/** Orders plans cheapest-first and drops inactive ones. */
export function sortActivePlans(plans: Plan[]): Plan[] {
  return plans.filter((p) => p.isActive !== false).sort((a, b) => a.priceMonthlyPaise - b.priceMonthlyPaise);
}

export interface PlanCardModel {
  code: string;
  name: string;
  priceLabel: string;
  perLabel: string;
  /** Extra line shown under the price, e.g. monthly equivalent + savings on annual. */
  note: string | null;
}

/** Pure view-model for the pricing toggle: what a plan card shows for the chosen interval. */
export function planCardModel(plan: Plan, interval: Interval): PlanCardModel {
  const savings = annualSavingsPaise(plan);
  const note =
    interval === "annual"
      ? savings > 0
        ? `About ${formatINR(monthlyEquivalentPaise(plan))} a month. You save ${formatINR(savings)} versus paying monthly.`
        : `About ${formatINR(monthlyEquivalentPaise(plan))} a month.`
      : null;
  return {
    code: plan.code,
    name: plan.name,
    priceLabel: formatINR(priceFor(plan, interval)),
    perLabel: intervalLabel(interval),
    note,
  };
}

export interface ComparisonRow {
  label: string;
  values: (string | boolean)[];
}

/** Feature comparison rows, one value per plan in the same order as `plans`. */
export function buildComparison(plans: Plan[]): ComparisonRow[] {
  return [
    { label: "Price per month", values: plans.map((p) => formatINR(p.priceMonthlyPaise)) },
    { label: "Price per year", values: plans.map((p) => formatINR(p.priceAnnualPaise)) },
    { label: "Branches", values: plans.map((p) => limitLabel(p.maxBranches, p.maxBranches === 1 ? "branch" : "branches")) },
    { label: "Staff accounts", values: plans.map((p) => limitLabel(p.maxStaff, "staff")) },
    { label: "Salon app (bookings, QR check-in, billing)", values: plans.map(() => true) },
    { label: "Custom roles and permissions", values: plans.map((p) => p.customRoles) },
    { label: "Windows desktop app", values: plans.map((p) => p.desktopAccess) },
    { label: "Analytics", values: plans.map((p) => (p.analyticsLevel === "full" ? "Full" : "Basic")) },
    { label: "CSV export", values: plans.map((p) => p.csvExport) },
    { label: "Bill templates", values: plans.map((p) => p.billTemplates) },
  ];
}
