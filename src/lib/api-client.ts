import type { ApiEnvelope, ApiErrorBody } from "./types";

/** Browser-side client. Talks ONLY to same-origin `/api/proxy/*` (the BFF); tokens never touch JS. */
export type FieldIssue = { field: string; issue: string };

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  /** Field-level issues (VALIDATION_FAILED). Empty for object-shaped details. */
  readonly details: FieldIssue[];
  /** Raw details when the API sends an object (e.g. PLAN_LIMIT {limit}, RATE_LIMITED {lockedUntil}). */
  readonly info: Record<string, unknown> | null;
  readonly reason: string | null;
  /** Seconds from the Retry-After header (429/503), if sent. */
  readonly retryAfterSec: number | null;
  constructor(
    status: number,
    code: string,
    message: string,
    opts: { details?: ApiErrorBody["error"]["details"]; reason?: string; retryAfterSec?: number | null } = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    const d = opts.details;
    this.details = Array.isArray(d) ? d : [];
    this.info = d && !Array.isArray(d) && typeof d === "object" ? d : null;
    this.reason = opts.reason ?? null;
    this.retryAfterSec = opts.retryAfterSec ?? null;
  }
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  idempotencyKey?: string;
  signal?: AbortSignal;
  /** Injectable for tests. */
  fetchImpl?: typeof fetch;
  /** Overrides the proxy prefix (auth routes live under /api/auth). */
  prefix?: string;
  /** Max automatic retries for 429/503 on GET (default 2). Writes are never retried automatically. */
  maxRetries?: number;
  /** Injectable for tests. */
  sleep?: (ms: number) => Promise<void>;
  random?: () => number;
}

function buildHeaders(opts: RequestOptions): Record<string, string> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  if (opts.idempotencyKey) headers["Idempotency-Key"] = opts.idempotencyKey;
  return headers;
}

/** Parses Retry-After (delta-seconds or HTTP date) into whole seconds, or null. */
export function parseRetryAfter(value: string | null, now = Date.now()): number | null {
  if (!value) return null;
  const n = Number(value);
  if (Number.isFinite(n) && n >= 0) return Math.ceil(n);
  const t = Date.parse(value);
  return Number.isNaN(t) ? null : Math.max(0, Math.ceil((t - now) / 1000));
}

/**
 * Delay before retry `attempt` (0-based): honours Retry-After as a floor, otherwise exponential
 * (500 ms, 1 s, 2 s...) capped at 8 s, with +/-25% jitter so clients do not retry in lock-step.
 */
export function backoffDelayMs(attempt: number, retryAfterSec: number | null, random: () => number = Math.random): number {
  const base = retryAfterSec !== null ? retryAfterSec * 1000 : Math.min(8000, 500 * 2 ** attempt);
  const jitter = 0.75 + random() * 0.5;
  const floor = retryAfterSec !== null ? retryAfterSec * 1000 : 0;
  return Math.min(30_000, Math.max(floor, Math.round(base * jitter)));
}

const RETRYABLE = new Set([429, 503]);

export async function apiRaw<T>(path: string, opts: RequestOptions = {}): Promise<ApiEnvelope<T>> {
  const f = opts.fetchImpl ?? fetch;
  const prefix = opts.prefix ?? "/api/proxy";
  const method = opts.method ?? "GET";
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const maxRetries = method === "GET" ? (opts.maxRetries ?? 2) : 0;

  for (let attempt = 0; ; attempt++) {
    let res: Response;
    try {
      res = await f(`${prefix}/${path.replace(/^\//, "")}`, {
        method,
        headers: buildHeaders(opts),
        body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
        signal: opts.signal,
        credentials: "same-origin",
        cache: "no-store",
      });
    } catch {
      throw new ApiError(0, "NETWORK", "Could not reach the server. Check your connection and try again.");
    }

    let json: unknown = null;
    if (res.status !== 204) {
      try {
        json = await res.json();
      } catch {
        json = null;
      }
    }

    if (res.ok) {
      if (json && typeof json === "object" && "data" in json) return json as ApiEnvelope<T>;
      return { data: json as T };
    }

    const retryAfterSec = parseRetryAfter(res.headers.get("Retry-After"));
    if (RETRYABLE.has(res.status) && attempt < maxRetries && !opts.signal?.aborted) {
      await sleep(backoffDelayMs(attempt, retryAfterSec, opts.random));
      continue;
    }
    const e = (json as ApiErrorBody | null)?.error;
    throw new ApiError(res.status, e?.code ?? "UNKNOWN", e?.message ?? `Request failed (${res.status})`, {
      details: e?.details,
      reason: e?.reason,
      retryAfterSec,
    });
  }
}

export async function api<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  return (await apiRaw<T>(path, opts)).data;
}

export const newIdempotencyKey = (): string =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`;

const REASON_COPY: Record<string, string> = {
  ALREADY_SUBSCRIBED: "You already have an active subscription. Cancel it at the end of the period first, then choose a new plan.",
  PLAN_NOT_CONFIGURED: "This plan can't be bought online yet. Please contact us and we'll sort it out.",
  INVALID_STATE: "That action isn't available for the subscription's current state.",
};

/** Human-friendly message for any thrown value, covering the API's generic error codes. */
export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.reason && REASON_COPY[e.reason]) return REASON_COPY[e.reason]!;
    switch (e.code) {
      case "RATE_LIMITED": {
        const until = typeof e.info?.lockedUntil === "string" ? new Date(e.info.lockedUntil) : null;
        if (until && !Number.isNaN(until.getTime())) {
          return `Too many attempts. Please try again after ${until.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}.`;
        }
        return e.retryAfterSec
          ? `Too many requests. Please wait ${e.retryAfterSec} second${e.retryAfterSec === 1 ? "" : "s"} and try again.`
          : "Too many requests. Please wait a moment and try again.";
      }
      case "UNAUTHENTICATED":
        return e.message || "Please sign in again.";
      case "FORBIDDEN":
        return "You don't have permission to do that.";
      case "PLAN_LIMIT":
        return e.message || "Your plan doesn't include that. Upgrade to Pro to unlock it.";
      case "SUBSCRIPTION_INACTIVE":
        return "Your subscription isn't active, so this salon is read-only. Subscribe to restore full access.";
      case "INTERNAL":
      case "UPSTREAM_UNAVAILABLE":
        return "Something went wrong on our side. Please try again in a moment.";
      default:
        if (e.status >= 500) return "Something went wrong on our side. Please try again in a moment.";
        return e.message;
    }
  }
  if (e instanceof Error) return e.message;
  return "Something went wrong. Please try again.";
}
