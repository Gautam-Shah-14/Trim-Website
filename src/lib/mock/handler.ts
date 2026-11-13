/**
 * In-memory fake of the Trim API for NEXT_PUBLIC_USE_MOCK=1. Response shapes follow Trim-BE/openapi.yaml
 * and the BE source (AuthResult, MeResult, SubscriptionView, AdminSalon, AdminStats, Lead, Invite, Pipeline).
 * Demo logins (password for all: Trim1234):
 *   owner@trim.test   -> salon owner (Glow Studio, approved, Pro trial)
 *   pending@trim.test -> owner whose salon awaits approval
 *   admin@trim.test   -> admin     agent@trim.test -> sales_agent
 */
import type { ActiveUsers } from "../active-users";
import { DEFAULT_PLANS } from "../pricing";
import type {
  AdminStats, AuthResult, ContactMessage, Invite, Lead, LeadStage, Membership, Pipeline, Plan, Receipt, Salon, Subscription, User,
} from "../types";

interface Result { status: number; json: unknown; headers?: Record<string, string> }
interface Req {
  method: string; path: string; query?: string; body?: unknown; accessToken?: string;
}
interface MockUser extends User { password: string; salonId?: string }
type MockSub = Subscription & { polls: number; pendingActivation: boolean };
interface MockLead extends Lead { ownerAgentId: string | null }
interface MockState {
  users: MockUser[];
  salons: (Salon & { ownerUserId?: string })[];
  subs: Record<string, MockSub>;
  receipts: Record<string, Receipt[]>;
  plans: Plan[];
  contacts: ContactMessage[];
  leads: MockLead[];
  invites: Record<string, { leadId: string; expiresAt: string; usedAt: string | null }>;
  contactHits: number[];
  seq: number;
}

const iso = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString();
const ok = (data: unknown, meta?: unknown): Result => ({ status: 200, json: meta ? { data, meta } : { data } });
const err = (status: number, code: string, message: string, extra: { details?: unknown; reason?: string; headers?: Record<string, string> } = {}): Result => ({
  status,
  json: { error: { code, message, ...(extra.details ? { details: extra.details } : {}), ...(extra.reason ? { reason: extra.reason } : {}) } },
  ...(extra.headers ? { headers: extra.headers } : {}),
});
const invalid = (field: string, issue: string) => err(422, "VALIDATION_FAILED", "Validation failed", { details: [{ field, issue }] });

function seed(): MockState {
  const mk = (id: string, fullName: string, email: string, role: User["role"], salonId?: string): MockUser => ({
    id, fullName, email, phone: null, role, password: "Trim1234", salonId,
  });
  const sub = (status: MockSub["status"], trialDays: number, planCode = "pro"): MockSub => ({
    planCode, interval: "monthly", status, trialEndsAt: trialDays ? iso(trialDays) : null, currentPeriodEnd: null, compUntil: null,
    cancelAtPeriodEnd: false, razorpaySubscriptionId: null, usage: { activeStaff: 2, customRoles: 0 }, polls: 0, pendingActivation: false,
  });
  return {
    users: [
      mk("u-owner", "Asha Verma", "owner@trim.test", "salon_user", "s-glow"),
      mk("u-pending", "Rohit Mehta", "pending@trim.test", "salon_user", "s-new"),
      mk("u-admin", "Trim Admin", "admin@trim.test", "admin"),
      mk("u-agent", "Sales Agent", "agent@trim.test", "sales_agent"),
    ],
    salons: [
      { id: "s-glow", name: "Glow Studio", city: "Pune", state: "Maharashtra", status: "approved", createdAt: iso(-20) },
      { id: "s-new", name: "Clip & Co", city: "Jaipur", state: "Rajasthan", status: "pending", createdAt: iso(-1) },
      { id: "s-q1", name: "The Razor Room", city: "Indore", state: "Madhya Pradesh", status: "pending", createdAt: iso(-2) },
      { id: "s-q2", name: "Lotus Beauty Lounge", city: "Surat", state: "Gujarat", status: "pending", createdAt: iso(-3) },
      { id: "s-ok", name: "Sharp Cuts", city: "Delhi", state: "Delhi", status: "approved", createdAt: iso(-40) },
    ],
    subs: { "s-glow": sub("trialing", 9), "s-new": sub("trialing", 13), "s-q1": sub("trialing", 12), "s-q2": sub("trialing", 11), "s-ok": sub("active", 0, "starter") },
    receipts: { "s-glow": [] },
    plans: structuredClone(DEFAULT_PLANS).map((p) => ({ ...p, trialDays: 14 })),
    contacts: [
      { id: "c1", name: "Priya Nair", email: "priya@example.test", phone: "+919800000001", salonName: "Priya's Salon", message: "Do you support two branches on the Starter plan?", status: "new", assignedTo: null, createdAt: iso(-1) },
      { id: "c2", name: "Vikram Rao", email: "vikram@example.test", phone: null, salonName: null, message: "How do I move my existing bookings into Trim?", status: "handled", assignedTo: null, createdAt: iso(-5) },
    ],
    leads: [
      { id: "l1", salonName: "Mane Attraction", ownerName: "Sunita Patil", phone: "+919800000002", email: null, city: "Nashik", source: "walk-in", stage: "new", notes: null, ownerAgentId: "u-agent", createdAt: iso(-2) },
      { id: "l2", salonName: "Fade Factory", ownerName: "Arjun Das", phone: null, email: "arjun@example.test", city: "Kolkata", source: "referral", stage: "contacted", notes: "Wants a demo next week", ownerAgentId: "u-agent", createdAt: iso(-6) },
      { id: "l3", salonName: "Silk & Scissors", ownerName: "Meera Joshi", phone: "+919800000003", email: null, city: "Pune", source: "instagram", stage: "trial", notes: null, ownerAgentId: "u-admin", createdAt: iso(-9) },
    ],
    invites: {},
    contactHits: [],
    seq: 100,
  };
}

const g = globalThis as unknown as { __trimMock?: MockState };
const state = (): MockState => (g.__trimMock ??= seed());

const tokenFor = (u: MockUser, kind: "at" | "rt") => `mock-${kind}.${u.id}`;
function userFromToken(token?: string): MockUser | null {
  const m = token?.match(/^mock-at\.(.+)$/);
  return m ? (state().users.find((u) => u.id === m[1]) ?? null) : null;
}
const publicUser = ({ password: _p, salonId: _s, ...rest }: MockUser): User => {
  void _p; void _s;
  return { avatarMediaId: null, mustChangePassword: false, ...rest };
};
function membershipsOf(u: MockUser): Membership[] {
  if (!u.salonId) return [];
  const s = state();
  const salon = s.salons.find((x) => x.id === u.salonId);
  const sub = s.subs[u.salonId];
  if (!salon) return [];
  const readOnly = sub ? ["halted", "cancelled", "expired"].includes(sub.status) : false;
  return [{
    salonId: salon.id, salonName: salon.name, salonStatus: salon.status, roleName: "owner", permissions: ["settings.edit", "billing.view", "analytics.view"],
    planCode: sub?.planCode, subscriptionStatus: sub?.status, readOnly, desktopAccess: sub?.planCode === "pro",
  }];
}
function authResult(u: MockUser, extra: Partial<AuthResult> = {}): AuthResult {
  return { accessToken: tokenFor(u, "at"), refreshToken: tokenFor(u, "rt"), expiresIn: 900, user: publicUser(u), memberships: membershipsOf(u), ...extra };
}
function adminSalon(s: MockState, salon: Salon & { ownerUserId?: string }): Salon {
  const owner = s.users.find((u) => u.salonId === salon.id);
  const sub = s.subs[salon.id];
  return {
    ...salon,
    subscription: sub ? { status: sub.status, planCode: sub.planCode, trialEndsAt: sub.trialEndsAt, compUntil: sub.compUntil } : undefined,
    owner: { name: owner?.fullName ?? null, email: owner?.email ?? null, phone: owner?.phone ?? null },
  };
}
function subView(s: MockState, id: string) {
  const { polls: _p, pendingActivation: _q, ...pub } = s.subs[id]!;
  void _p; void _q;
  return { ...pub, entitlements: { desktopAccess: pub.planCode === "pro" }, limits: {}, recentReceipts: (s.receipts[id] ?? []).slice(0, 5) };
}

/** Realistic active-user fixture: weekday/weekend rhythm, a slow upward trend, and two days missing (the API omits zero days). */
function mockActiveUsers(): ActiveUsers {
  const asOf = new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10); // IST date
  const end = Date.parse(asOf + "T00:00:00Z");
  const series: { day: string; dau: number }[] = [];
  for (let i = 29; i >= 0; i--) {
    if (i === 12 || i === 13) continue;
    const d = new Date(end - i * 86_400_000);
    const weekend = d.getUTCDay() === 0 || d.getUTCDay() === 6;
    series.push({ day: d.toISOString().slice(0, 10), dau: Math.round((weekend ? 58 : 41) + (29 - i) * 0.8 + ((i * 7) % 5)) });
  }
  const dau = series[series.length - 1]!.dau;
  return {
    asOf, dau, wau: 212, mau: 486,
    byRole: { customer: { dau: dau - 9, wau: 181, mau: 431 }, salon_user: { dau: 9, wau: 31, mau: 55 } },
    series,
  };
}

type Body = Record<string, unknown>;
const asBody = (b: unknown): Body => (b && typeof b === "object" ? (b as Body) : {});
const leadOut = ({ ...l }: MockLead): Lead => l;

export function mockHandle(r: Req): Result {
  const s = state();
  const parts = r.path.split("/").filter(Boolean);
  const [a, b, c, d] = parts;
  const m = r.method.toUpperCase();
  const user = userFromToken(r.accessToken);
  const body = asBody(r.body);
  const page = { limit: 100, nextCursor: null };

  // ---- public
  if (m === "GET" && a === "plans" && !b) return ok(s.plans.filter((p) => p.isActive !== false));
  if (m === "POST" && a === "contact") {
    // Mimics the API's per-IP contact limiter so the 429 handling can be tried locally.
    const now = Date.now();
    s.contactHits = s.contactHits.filter((t) => now - t < 60_000);
    if (s.contactHits.length >= 5) return err(429, "RATE_LIMITED", "Too many messages. Please try again later.", { headers: { "retry-after": "20" } });
    s.contactHits.push(now);
    if (body.website) return { status: 201, json: { data: { ok: true } } };
    s.contacts.unshift({
      id: `c${++s.seq}`, name: String(body.name), email: String(body.email), phone: (body.phone as string) ?? null,
      salonName: (body.salonName as string) ?? null, message: String(body.message), status: "new", assignedTo: null, createdAt: new Date().toISOString(),
    });
    return { status: 201, json: { data: { ok: true } } };
  }

  // ---- founding-salon waitlist. Test emails: "closed" -> 409, "ratelimit" -> 429, "servererror" -> 500.
  if (a === "waitlist") {
    if (m === "GET" && b === "status") return ok({ open: true });
    if (m === "POST" && !b) {
      const email = String(body.email ?? "").toLowerCase();
      if (email.includes("closed")) return err(409, "CONFLICT", "The waitlist is closed.", { reason: "WAITLIST_CLOSED" });
      if (email.includes("ratelimit")) return err(429, "RATE_LIMITED", "Too many requests.", { headers: { "retry-after": "30" } });
      if (email.includes("servererror")) return err(500, "INTERNAL", "Something went wrong.");
      if (email.includes("invalid")) return invalid("email", "This email address cannot receive mail");
      return { status: 201, json: { data: { status: "joined", founding: true, createdAt: new Date().toISOString() } } };
    }
  }

  // ---- auth
  if (a === "auth") {
    if (m === "POST" && b === "login") {
      const id = String(body.identifier ?? "").toLowerCase();
      const u = s.users.find((x) => x.email === id);
      if (!u || u.password !== body.password) return err(401, "UNAUTHENTICATED", "Incorrect email or password.");
      return ok(authResult(u));
    }
    if (m === "POST" && b === "register-owner") {
      const email = String(body.email ?? "").toLowerCase();
      if (s.users.some((x) => x.email === email)) return err(409, "CONFLICT", "An account with this email already exists.");
      const code = typeof body.inviteCode === "string" ? body.inviteCode : "";
      if (code) {
        const inv = s.invites[code];
        if (!inv || inv.usedAt || new Date(inv.expiresAt) < new Date()) return invalid("inviteCode", "invalid or expired");
        inv.usedAt = new Date().toISOString();
      }
      const salonIn = asBody(body.salon);
      const id = `${++s.seq}`;
      const salon: Salon = { id: `s-${id}`, name: String(salonIn.name), city: String(salonIn.city ?? ""), status: "pending", createdAt: new Date().toISOString() };
      s.salons.push(salon);
      const u: MockUser = { id: `u-${id}`, fullName: String(body.fullName), email, phone: String(body.phone ?? ""), role: "salon_user", password: String(body.password), salonId: salon.id };
      s.users.push(u);
      s.subs[salon.id] = { planCode: "pro", interval: "monthly", status: "trialing", trialEndsAt: iso(14), currentPeriodEnd: null, compUntil: null, cancelAtPeriodEnd: false, razorpaySubscriptionId: null, usage: { activeStaff: 1, customRoles: 0 }, polls: 0, pendingActivation: false };
      return { status: 201, json: { data: authResult(u, { salon: { id: salon.id, name: salon.name, status: "pending" } }) } };
    }
    if (m === "POST" && b === "refresh") {
      const mt = String(body.refreshToken ?? "").match(/^mock-rt\.(.+)$/);
      const u = mt ? s.users.find((x) => x.id === mt[1]) : undefined;
      if (!u) return err(401, "UNAUTHENTICATED", "Session expired. Please sign in again.");
      return ok({ accessToken: tokenFor(u, "at"), refreshToken: tokenFor(u, "rt"), expiresIn: 900 });
    }
    if (m === "POST" && (b === "logout" || b === "logout-all")) return { status: 204, json: null };
  }

  if (!user) return err(401, "UNAUTHENTICATED", "Please sign in.");
  if (m === "GET" && a === "me") return ok({ user: publicUser(user), memberships: membershipsOf(user) });

  // ---- salon-scoped (owner)
  if (a === "salons" && b) {
    const salon = s.salons.find((x) => x.id === b);
    if (!salon || (user.salonId !== b && user.role !== "admin")) return err(404, "NOT_FOUND", "Salon not found.");
    if (!c && m === "GET") return ok(salon);
    if (c === "subscription") {
      if (user.role !== "admin" && user.salonId !== b) return err(403, "FORBIDDEN", "Owner access required.");
      const sub = (s.subs[b] ??= { planCode: "starter", interval: "monthly", status: "expired", trialEndsAt: null, currentPeriodEnd: null, compUntil: null, cancelAtPeriodEnd: false, razorpaySubscriptionId: null, usage: { activeStaff: 1, customRoles: 0 }, polls: 0, pendingActivation: false });
      if (m === "GET" && !d) {
        if (sub.pendingActivation && ++sub.polls >= 2) {
          sub.status = "active"; sub.pendingActivation = false; sub.currentPeriodEnd = iso(sub.interval === "annual" ? 365 : 30); sub.trialEndsAt = null;
          const plan = s.plans.find((p) => p.code === sub.planCode);
          const amount = plan ? (sub.interval === "annual" ? plan.priceAnnualPaise : plan.priceMonthlyPaise) : 0;
          (s.receipts[b] ??= []).unshift({ id: `r${++s.seq}`, receiptNo: `TRIM-R-${String(s.seq).padStart(6, "0")}`, amountPaise: amount, periodStart: new Date().toISOString(), periodEnd: sub.currentPeriodEnd, issuedAt: new Date().toISOString(), kind: "receipt" });
        }
        return ok(subView(s, b));
      }
      if (m === "POST" && d === "checkout") {
        if (!["starter", "pro"].includes(String(body.planCode)) || !["monthly", "annual"].includes(String(body.interval))) return invalid("planCode", "invalid");
        if (sub.status === "active" && !sub.cancelAtPeriodEnd) return err(409, "CONFLICT", "You already have an active subscription. Cancel it first to change plan.", { reason: "ALREADY_SUBSCRIBED" });
        sub.planCode = String(body.planCode); sub.interval = body.interval === "annual" ? "annual" : "monthly";
        sub.pendingActivation = true; sub.polls = 0; sub.razorpaySubscriptionId = `sub_mock_${++s.seq}`;
        return ok({ razorpaySubscriptionId: sub.razorpaySubscriptionId, keyId: "rzp_test_mock" });
      }
      if (m === "POST" && d === "cancel") {
        if (!["active", "trialing", "past_due"].includes(sub.status)) return err(409, "CONFLICT", `A ${sub.status} subscription cannot be cancelled`, { reason: "INVALID_STATE" });
        sub.cancelAtPeriodEnd = true;
        return ok(subView(s, b));
      }
      if (m === "GET" && d === "receipts") return ok(s.receipts[b] ?? [], page);
    }
    return err(404, "NOT_FOUND", "Not found.");
  }

  // ---- admin
  if (a === "admin") {
    if (user.role !== "admin") return err(403, "FORBIDDEN", "Admin access required.");
    if (b === "salons") {
      if (m === "GET" && !c) {
        const st = new URLSearchParams(r.query).get("status");
        return ok(s.salons.filter((x) => !st || x.status === st).map((x) => adminSalon(s, x)), page);
      }
      if (m === "PATCH" && c) {
        const salon = s.salons.find((x) => x.id === c);
        if (!salon) return err(404, "NOT_FOUND", "Salon not found.");
        if (!["approved", "suspended", "pending"].includes(String(body.status))) return invalid("status", "invalid");
        salon.status = body.status as Salon["status"];
        return ok(salon);
      }
    }
    if (b === "plans") {
      if (m === "GET" && !c) return ok(s.plans);
      if (m === "PATCH" && c) {
        const p = s.plans.find((x) => x.code === c);
        if (!p) return err(404, "NOT_FOUND", "Plan not found.");
        if (typeof body.priceMonthlyPaise === "number") p.priceMonthlyPaise = body.priceMonthlyPaise;
        if (typeof body.priceAnnualPaise === "number") p.priceAnnualPaise = body.priceAnnualPaise;
        return ok(p);
      }
    }
    if (b === "contact-messages") {
      if (m === "GET") return ok(s.contacts, page);
      if (m === "PATCH" && c) {
        const msg = s.contacts.find((x) => x.id === c);
        if (!msg) return err(404, "NOT_FOUND", "Message not found.");
        if (body.status === "handled" || body.status === "new") msg.status = body.status;
        return ok(msg);
      }
    }
    if (b === "stats" && m === "GET") {
      const subs = Object.values(s.subs);
      const stats: AdminStats = {
        customers: 0,
        salons: { total: s.salons.length, pending: s.salons.filter((x) => x.status === "pending").length, approved: s.salons.filter((x) => x.status === "approved").length },
        subscriptions: { active: subs.filter((x) => x.status === "active").length, trialing: subs.filter((x) => x.status === "trialing").length, troubled: subs.filter((x) => x.status === "past_due" || x.status === "halted").length },
        bookingsLast30Days: 0,
        newContactMessages: s.contacts.filter((x) => x.status === "new").length,
        subscriptionReceiptsLast30DaysPaise: Object.values(s.receipts).flat().reduce((n, x) => n + x.amountPaise, 0),
        leads: s.leads.length,
        activeUsers: mockActiveUsers(),
      };
      return ok(stats);
    }
  }

  // ---- sales (sales_agent sees own leads only; admin sees all)
  if (a === "sales") {
    if (user.role !== "admin" && user.role !== "sales_agent") return err(403, "FORBIDDEN", "Sales access required.");
    const mine = (l: MockLead) => user.role === "admin" || l.ownerAgentId === user.id;
    if (b === "leads") {
      if (m === "GET" && !c) return ok(s.leads.filter(mine).map(leadOut), page);
      if (m === "POST" && !c) {
        if (!body.salonName) return invalid("salonName", "required");
        const lead: MockLead = { id: `l${++s.seq}`, salonName: String(body.salonName), ownerName: (body.ownerName as string) ?? null, phone: (body.phone as string) ?? null, email: (body.email as string) ?? null, city: (body.city as string) ?? null, source: (body.source as string) ?? null, stage: "new", notes: (body.notes as string) ?? null, ownerAgentId: user.id, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
        s.leads.unshift(lead);
        return { status: 201, json: { data: leadOut(lead) } };
      }
      const lead = s.leads.find((x) => x.id === c && mine(x));
      if (!lead) return err(404, "NOT_FOUND", "Lead not found.");
      if (m === "GET" && !d) return ok(leadOut(lead));
      if (m === "PATCH" && !d) {
        if (typeof body.stage === "string") lead.stage = body.stage as LeadStage;
        if (typeof body.notes === "string") lead.notes = body.notes;
        lead.updatedAt = new Date().toISOString();
        return ok(leadOut(lead));
      }
      if (m === "POST" && d === "invite") {
        const code = `inv${Math.random().toString(36).slice(2, 12)}`;
        const expiresAt = iso(30);
        s.invites[code] = { leadId: lead.id, expiresAt, usedAt: null };
        if (lead.stage === "new") lead.stage = "contacted";
        const out: Invite = { code, url: `/register?invite=${encodeURIComponent(code)}`, expiresAt };
        return { status: 201, json: { data: out } };
      }
    }
    if (b === "pipeline" && m === "GET") {
      const stages = (["new", "contacted", "trial", "subscribed", "lost"] as LeadStage[]).map((stage) => ({ stage, count: s.leads.filter((l) => mine(l) && l.stage === stage).length }));
      const out: Pipeline = { stages, total: stages.reduce((n, x) => n + x.count, 0) };
      return ok(out);
    }
  }

  return err(404, "NOT_FOUND", "Not found.");
}
