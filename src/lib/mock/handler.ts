/**
 * In-memory fake of the Trim API (spec section 6) for NEXT_PUBLIC_USE_MOCK=1.
 * Demo logins (password for all: Trim1234):
 *   owner@trim.test   -> salon owner (Glow Studio, approved, Pro trial)
 *   pending@trim.test -> owner whose salon awaits approval
 *   admin@trim.test   -> admin     agent@trim.test -> sales_agent
 */
import { DEFAULT_PLANS } from "../pricing";
import type {
  AdminStats, ContactMessage, Lead, LeadStage, Membership, Plan, Receipt, Salon, Subscription, User,
} from "../types";

interface Result { status: number; json: unknown }
interface Req {
  method: string; path: string; query?: string; body?: unknown; accessToken?: string;
}
interface MockUser extends User { password: string; salonId?: string }
interface MockState {
  users: MockUser[];
  salons: Salon[];
  subs: Record<string, Subscription & { polls: number; pendingActivation: boolean }>;
  receipts: Record<string, Receipt[]>;
  plans: Plan[];
  contacts: ContactMessage[];
  leads: Lead[];
  seq: number;
}

const iso = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString();
const ok = (data: unknown, meta?: unknown): Result => ({ status: 200, json: meta ? { data, meta } : { data } });
const err = (status: number, code: string, message: string, details?: { field: string; issue: string }[]): Result => ({
  status, json: { error: { code, message, ...(details ? { details } : {}) } },
});

function seed(): MockState {
  const mk = (id: string, fullName: string, email: string, platformRole: User["platformRole"], salonId?: string): MockUser => ({
    id, fullName, email, phone: null, platformRole, password: "Trim1234", salonId,
  });
  return {
    users: [
      mk("u-owner", "Asha Verma", "owner@trim.test", "salon_user", "s-glow"),
      mk("u-pending", "Rohit Mehta", "pending@trim.test", "salon_user", "s-new"),
      mk("u-admin", "Trim Admin", "admin@trim.test", "admin"),
      mk("u-agent", "Sales Agent", "agent@trim.test", "sales_agent"),
    ],
    salons: [
      { id: "s-glow", name: "Glow Studio", city: "Pune", state: "Maharashtra", status: "approved", createdAt: iso(-20), ownerName: "Asha Verma", ownerEmail: "owner@trim.test", subscriptionStatus: "trialing" },
      { id: "s-new", name: "Clip & Co", city: "Jaipur", state: "Rajasthan", status: "pending", createdAt: iso(-1), ownerName: "Rohit Mehta", ownerEmail: "pending@trim.test", subscriptionStatus: "trialing" },
      { id: "s-q1", name: "The Razor Room", city: "Indore", state: "Madhya Pradesh", status: "pending", createdAt: iso(-2), ownerName: "Imran Qureshi", ownerEmail: "imran@example.test", subscriptionStatus: "trialing" },
      { id: "s-q2", name: "Lotus Beauty Lounge", city: "Surat", state: "Gujarat", status: "pending", createdAt: iso(-3), ownerName: "Neha Shah", ownerEmail: "neha@example.test", subscriptionStatus: "trialing" },
      { id: "s-ok", name: "Sharp Cuts", city: "Delhi", state: "Delhi", status: "approved", createdAt: iso(-40), ownerName: "Karan Singh", ownerEmail: "karan@example.test", subscriptionStatus: "active" },
    ],
    subs: {
      "s-glow": { planCode: "pro", interval: "monthly", status: "trialing", trialEndsAt: iso(9), currentPeriodEnd: null, compUntil: null, cancelAtPeriodEnd: false, usage: { staff: 2, branches: 1 }, polls: 0, pendingActivation: false },
      "s-new": { planCode: "pro", interval: "monthly", status: "trialing", trialEndsAt: iso(13), currentPeriodEnd: null, compUntil: null, cancelAtPeriodEnd: false, usage: { staff: 1, branches: 1 }, polls: 0, pendingActivation: false },
    },
    receipts: {
      "s-glow": [],
    },
    plans: structuredClone(DEFAULT_PLANS),
    contacts: [
      { id: "c1", name: "Priya Nair", email: "priya@example.test", phone: "+919800000001", salonName: "Priya's Salon", message: "Do you support two branches on the Starter plan?", status: "new", createdAt: iso(-1) },
      { id: "c2", name: "Vikram Rao", email: "vikram@example.test", phone: null, salonName: null, message: "How do I move my existing bookings into Trim?", status: "handled", createdAt: iso(-5) },
    ],
    leads: [
      { id: "l1", salonName: "Mane Attraction", ownerName: "Sunita Patil", phone: "+919800000002", email: null, city: "Nashik", source: "walk-in", stage: "new", notes: null, createdAt: iso(-2) },
      { id: "l2", salonName: "Fade Factory", ownerName: "Arjun Das", phone: null, email: "arjun@example.test", city: "Kolkata", source: "referral", stage: "contacted", notes: "Wants a demo next week", createdAt: iso(-6) },
      { id: "l3", salonName: "Silk & Scissors", ownerName: "Meera Joshi", phone: "+919800000003", email: null, city: "Pune", source: "instagram", stage: "trial", notes: null, createdAt: iso(-9) },
    ],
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
  return rest;
};
function membershipsOf(u: MockUser): Membership[] {
  if (!u.salonId) return [];
  const salon = state().salons.find((s) => s.id === u.salonId);
  return salon ? [{ salonId: salon.id, salonName: salon.name, roleName: "owner", permissions: ["settings.edit", "billing.view", "analytics.view"] }] : [];
}

type Body = Record<string, unknown>;
const asBody = (b: unknown): Body => (b && typeof b === "object" ? (b as Body) : {});

export function mockHandle(r: Req): Result {
  const s = state();
  const parts = r.path.split("/").filter(Boolean);
  const [a, b, c, d] = parts;
  const m = r.method.toUpperCase();
  const user = userFromToken(r.accessToken);
  const body = asBody(r.body);

  // ---- public
  if (m === "GET" && a === "plans" && !b) return ok(s.plans);
  if (m === "POST" && a === "contact") {
    if (body.website) return err(422, "VALIDATION_FAILED", "Invalid submission");
    s.contacts.unshift({
      id: `c${++s.seq}`, name: String(body.name), email: String(body.email), phone: (body.phone as string) ?? null,
      salonName: (body.salonName as string) ?? null, message: String(body.message), status: "new", createdAt: new Date().toISOString(),
    });
    return { status: 201, json: { data: { received: true } } };
  }

  // ---- auth
  if (a === "auth") {
    if (m === "POST" && b === "login") {
      const id = String(body.identifier ?? "").toLowerCase();
      const u = s.users.find((x) => x.email === id);
      if (!u || u.password !== body.password) return err(401, "UNAUTHENTICATED", "Incorrect email or password.");
      return ok({ accessToken: tokenFor(u, "at"), refreshToken: tokenFor(u, "rt"), user: publicUser(u), memberships: membershipsOf(u) });
    }
    if (m === "POST" && b === "register-owner") {
      const email = String(body.email ?? "").toLowerCase();
      if (s.users.some((x) => x.email === email)) return err(409, "CONFLICT", "An account with this email already exists.", [{ field: "email", issue: "already registered" }]);
      const salonIn = asBody(body.salon);
      const id = `${++s.seq}`;
      const salon: Salon = { id: `s-${id}`, name: String(salonIn.name), city: String(salonIn.city ?? ""), status: "pending", createdAt: new Date().toISOString(), ownerName: String(body.fullName), ownerEmail: email, subscriptionStatus: "trialing" };
      s.salons.push(salon);
      s.users.push({ id: `u-${id}`, fullName: String(body.fullName), email, phone: String(body.phone ?? ""), platformRole: "salon_user", password: String(body.password), salonId: salon.id });
      s.subs[salon.id] = { planCode: "pro", interval: "monthly", status: "trialing", trialEndsAt: iso(14), currentPeriodEnd: null, compUntil: null, cancelAtPeriodEnd: false, usage: { staff: 1, branches: 1 }, polls: 0, pendingActivation: false };
      return { status: 201, json: { data: { userId: `u-${id}`, salonId: salon.id } } };
    }
    if (m === "POST" && b === "refresh") {
      const mt = String(body.refreshToken ?? "").match(/^mock-rt\.(.+)$/);
      const u = mt ? s.users.find((x) => x.id === mt[1]) : undefined;
      if (!u) return err(401, "UNAUTHENTICATED", "Session expired. Please sign in again.");
      return ok({ accessToken: tokenFor(u, "at"), refreshToken: tokenFor(u, "rt") });
    }
    if (m === "POST" && (b === "logout" || b === "logout-all")) return { status: 204, json: null };
  }

  if (!user) return err(401, "UNAUTHENTICATED", "Please sign in.");
  if (m === "GET" && a === "me") return ok({ ...publicUser(user), memberships: membershipsOf(user) });

  // ---- salon-scoped (owner)
  if (a === "salons" && b) {
    const salon = s.salons.find((x) => x.id === b);
    const isStaffOfAdmin = user.platformRole === "admin";
    if (!salon || (user.salonId !== b && !isStaffOfAdmin)) return err(404, "NOT_FOUND", "Salon not found.");
    if (!c && m === "GET") return ok(salon);
    if (c === "subscription") {
      const sub = (s.subs[b] ??= { planCode: "starter", interval: "monthly", status: "expired", trialEndsAt: null, currentPeriodEnd: null, compUntil: null, cancelAtPeriodEnd: false, polls: 0, pendingActivation: false });
      if (m === "GET" && !d) {
        if (sub.pendingActivation && ++sub.polls >= 2) {
          sub.status = "active"; sub.pendingActivation = false; sub.currentPeriodEnd = iso(sub.interval === "annual" ? 365 : 30); sub.trialEndsAt = null;
          const plan = s.plans.find((p) => p.code === sub.planCode);
          const amount = plan ? (sub.interval === "annual" ? plan.priceAnnualPaise : plan.priceMonthlyPaise) : 0;
          (s.receipts[b] ??= []).unshift({ id: `r${++s.seq}`, receiptNo: `TRIM-R-${String(s.seq).padStart(6, "0")}`, amountPaise: amount, periodStart: new Date().toISOString(), periodEnd: sub.currentPeriodEnd, issuedAt: new Date().toISOString() });
          salon.subscriptionStatus = "active";
        }
        const { polls: _p, pendingActivation: _q, ...pub } = sub;
        void _p; void _q;
        return ok(pub);
      }
      if (m === "POST" && d === "checkout") {
        sub.planCode = String(body.planCode); sub.interval = body.interval === "annual" ? "annual" : "monthly";
        sub.pendingActivation = true; sub.polls = 0;
        return ok({ razorpaySubscriptionId: `sub_mock_${++s.seq}`, keyId: "rzp_test_mock" });
      }
      if (m === "POST" && d === "cancel") { sub.cancelAtPeriodEnd = true; return ok({ cancelAtPeriodEnd: true }); }
      if (m === "GET" && d === "receipts") return ok(s.receipts[b] ?? []);
    }
    return err(404, "NOT_FOUND", "Not found.");
  }

  // ---- admin
  if (a === "admin") {
    if (user.platformRole !== "admin") return err(403, "FORBIDDEN", "Admin access required.");
    if (b === "salons") {
      if (m === "GET" && !c) {
        const st = new URLSearchParams(r.query).get("status");
        return ok(s.salons.filter((x) => !st || x.status === st));
      }
      if (m === "PATCH" && c) {
        const salon = s.salons.find((x) => x.id === c);
        if (!salon) return err(404, "NOT_FOUND", "Salon not found.");
        if (!["approved", "suspended", "pending"].includes(String(body.status))) return err(422, "VALIDATION_FAILED", "Invalid status", [{ field: "status", issue: "invalid" }]);
        salon.status = body.status as Salon["status"];
        return ok(salon);
      }
    }
    if (b === "plans" && m === "PATCH" && c) {
      const p = s.plans.find((x) => x.code === c);
      if (!p) return err(404, "NOT_FOUND", "Plan not found.");
      if (typeof body.priceMonthlyPaise === "number") p.priceMonthlyPaise = body.priceMonthlyPaise;
      if (typeof body.priceAnnualPaise === "number") p.priceAnnualPaise = body.priceAnnualPaise;
      return ok(p);
    }
    if (b === "contact-messages") {
      if (m === "GET") return ok(s.contacts);
      if (m === "PATCH" && c) {
        const msg = s.contacts.find((x) => x.id === c);
        if (!msg) return err(404, "NOT_FOUND", "Message not found.");
        if (body.status === "handled" || body.status === "new") msg.status = body.status;
        return ok(msg);
      }
    }
    if (b === "stats" && m === "GET") {
      const subs: AdminStats["subscriptions"] = {};
      for (const sub of Object.values(s.subs)) subs[sub.status] = (subs[sub.status] ?? 0) + 1;
      const stats: AdminStats = {
        salons: { total: s.salons.length, pending: s.salons.filter((x) => x.status === "pending").length, approved: s.salons.filter((x) => x.status === "approved").length, suspended: s.salons.filter((x) => x.status === "suspended").length },
        subscriptions: subs, users: s.users.length, contactNew: s.contacts.filter((x) => x.status === "new").length, leads: s.leads.length,
      };
      return ok(stats);
    }
  }

  // ---- sales (sales_agent or admin)
  if (a === "sales") {
    if (user.platformRole !== "admin" && user.platformRole !== "sales_agent") return err(403, "FORBIDDEN", "Sales access required.");
    if (b === "leads") {
      if (m === "GET" && !c) return ok(s.leads);
      if (m === "POST" && !c) {
        const lead: Lead = { id: `l${++s.seq}`, salonName: String(body.salonName), ownerName: String(body.ownerName), phone: (body.phone as string) ?? null, email: (body.email as string) ?? null, city: (body.city as string) ?? null, source: (body.source as string) ?? null, stage: "new", notes: (body.notes as string) ?? null, createdAt: new Date().toISOString() };
        s.leads.unshift(lead);
        return { status: 201, json: { data: lead } };
      }
      const lead = s.leads.find((x) => x.id === c);
      if (!lead) return err(404, "NOT_FOUND", "Lead not found.");
      if (m === "PATCH" && !d) {
        if (typeof body.stage === "string") lead.stage = body.stage as LeadStage;
        if (typeof body.notes === "string") lead.notes = body.notes;
        return ok(lead);
      }
      if (m === "POST" && d === "invite") {
        const code = `INV-${lead.id.toUpperCase()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
        return ok({ inviteCode: code, registerUrl: `/register?invite=${code}&salon=${encodeURIComponent(lead.salonName)}&owner=${encodeURIComponent(lead.ownerName)}` });
      }
    }
    if (b === "pipeline" && m === "GET") {
      const counts: Record<string, number> = { new: 0, contacted: 0, trial: 0, subscribed: 0, lost: 0 };
      for (const l of s.leads) counts[l.stage] = (counts[l.stage] ?? 0) + 1;
      return ok(counts);
    }
  }

  return err(404, "NOT_FOUND", "Not found.");
}
