import type { ActiveUsers } from "./active-users";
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
  trialDays?: number;
}

/** Matches openapi.yaml User (the role field is `role`, not `platformRole`). */
export interface User {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  role: PlatformRole;
  avatarMediaId?: string | null;
  mustChangePassword?: boolean;
}

export interface Membership {
  salonId: string;
  salonName: string;
  roleName: string;
  permissions: string[];
  salonStatus?: SalonStatus;
  staffId?: string;
  roleId?: string;
  planCode?: string;
  subscriptionStatus?: SubscriptionStatus;
  readOnly?: boolean;
  desktopAccess?: boolean;
}

/** POST /auth/login and POST /auth/register-owner (AuthResult). */
export interface AuthResult {
  accessToken: string;
  refreshToken: string;
  expiresIn?: number;
  user: User;
  memberships: Membership[];
  salon?: { id: string; name: string; status: SalonStatus };
}

export interface SessionInfo {
  user: User;
  memberships: Membership[];
}

/** Salon (GET /salons/:id) and AdminSalon (GET /admin/salons: adds subscription + owner). */
export interface Salon {
  id: string;
  name: string;
  slug?: string;
  city: string | null;
  state?: string | null;
  phone?: string | null;
  status: SalonStatus;
  createdAt: string;
  subscription?: { status: SubscriptionStatus; planCode: string; trialEndsAt: string | null; compUntil: string | null };
  owner?: { name: string | null; email: string | null; phone: string | null };
}

export interface Receipt {
  id: string;
  receiptNo: string;
  amountPaise: number;
  periodStart: string;
  periodEnd: string;
  issuedAt: string;
  razorpayPaymentId?: string | null;
  kind?: "receipt";
}

export interface Subscription {
  planCode: string;
  interval: Interval;
  status: SubscriptionStatus;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
  compUntil: string | null;
  cancelAtPeriodEnd: boolean;
  razorpaySubscriptionId?: string | null;
  limits?: Record<string, unknown>;
  usage?: { activeStaff?: number; customRoles?: number };
  recentReceipts?: Receipt[];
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
  assignedTo?: string | null;
  createdAt: string;
}

export type LeadStage = "new" | "contacted" | "trial" | "subscribed" | "lost";
export interface Lead {
  id: string;
  salonName: string;
  ownerName: string | null;
  phone: string | null;
  email: string | null;
  city: string | null;
  source: string | null;
  stage: LeadStage;
  notes: string | null;
  ownerAgentId?: string | null;
  createdAt: string;
  updatedAt?: string;
}

/** GET /admin/stats */
export interface AdminStats {
  customers: number;
  salons: { total: number; pending: number; approved: number };
  subscriptions: { active: number; trialing: number; troubled: number };
  bookingsLast30Days: number;
  newContactMessages: number;
  subscriptionReceiptsLast30DaysPaise: number;
  leads: number;
  /** Absent on older APIs; the admin UI then hides the section. */
  activeUsers?: ActiveUsers;
}

/** POST /sales/leads/:id/invite */
export interface Invite {
  code: string;
  url: string;
  expiresAt: string;
}

/** GET /sales/pipeline */
export interface Pipeline {
  stages: { stage: LeadStage; count: number }[];
  total: number;
}

export interface ApiEnvelope<T> {
  data: T;
  meta?: { nextCursor?: string | null } & Record<string, unknown>;
}
export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    /** Array of {field, issue} for VALIDATION_FAILED; an object (e.g. {limit}) for PLAN_LIMIT. */
    details?: { field: string; issue: string }[] | Record<string, unknown>;
    /** Machine-readable sub-reason on CONFLICT/FORBIDDEN, e.g. ALREADY_SUBSCRIBED. */
    reason?: string;
  };
}
