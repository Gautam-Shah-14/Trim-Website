/** Types mirror the API contract in the platform spec section 6 (camelCase JSON). */
export type Interval = "monthly" | "annual";
export type PlatformRole = "customer" | "salon_user" | "admin" | "sales_agent";
export type SalonStatus = "pending" | "approved" | "suspended";
export type SubscriptionStatus = "trialing" | "active" | "past_due" | "halted" | "cancelled" | "expired";

export interface Plan {
  code: "starter" | "pro" | (string & {});
  name: string;
  priceMonthlyPaise: number;
  priceAnnualPaise: number;
  maxBranches: number | null;
  maxStaff: number | null;
  customRoles: boolean;
  desktopAccess: boolean;
  analyticsLevel: "basic" | "full";
  csvExport: boolean;
  billTemplates: boolean;
  isActive?: boolean;
}

export interface User {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  platformRole: PlatformRole;
}

export interface Membership {
  salonId: string;
  salonName: string;
  roleName: string;
  permissions: string[];
}

export interface SessionInfo {
  user: User;
  memberships: Membership[];
}

export interface Salon {
  id: string;
  name: string;
  slug?: string;
  city: string | null;
  state?: string | null;
  phone?: string | null;
  status: SalonStatus;
  createdAt: string;
  ownerName?: string;
  ownerEmail?: string;
  ownerPhone?: string;
  subscriptionStatus?: SubscriptionStatus;
}

export interface Receipt {
  id: string;
  receiptNo: string;
  amountPaise: number;
  periodStart: string;
  periodEnd: string;
  issuedAt: string;
}

export interface Subscription {
  planCode: string;
  interval: Interval;
  status: SubscriptionStatus;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
  compUntil: string | null;
  cancelAtPeriodEnd: boolean;
  usage?: { staff?: number; branches?: number };
}

export interface CheckoutResult {
  razorpaySubscriptionId: string;
  keyId: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  salonName: string | null;
  message: string;
  status: "new" | "handled";
  createdAt: string;
}

export type LeadStage = "new" | "contacted" | "trial" | "subscribed" | "lost";
export interface Lead {
  id: string;
  salonName: string;
  ownerName: string;
  phone: string | null;
  email: string | null;
  city: string | null;
  source: string | null;
  stage: LeadStage;
  notes: string | null;
  createdAt: string;
}

export interface AdminStats {
  salons: { total: number; pending: number; approved: number; suspended: number };
  subscriptions: Partial<Record<SubscriptionStatus, number>>;
  users: number;
  contactNew: number;
  leads: number;
}

export interface ApiEnvelope<T> {
  data: T;
  meta?: { nextCursor?: string | null } & Record<string, unknown>;
}
export interface ApiErrorBody {
  error: { code: string; message: string; details?: { field: string; issue: string }[] };
}
