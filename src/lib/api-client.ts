import type { ApiEnvelope, ApiErrorBody } from "./types";

/** Browser-side client. Talks ONLY to same-origin `/api/proxy/*` (the BFF); tokens never touch JS. */
export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details: { field: string; issue: string }[];
  constructor(status: number, code: string, message: string, details: { field: string; issue: string }[] = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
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
}

function buildHeaders(opts: RequestOptions): Record<string, string> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  if (opts.idempotencyKey) headers["Idempotency-Key"] = opts.idempotencyKey;
  return headers;
}

export async function apiRaw<T>(path: string, opts: RequestOptions = {}): Promise<ApiEnvelope<T>> {
  const f = opts.fetchImpl ?? fetch;
  const prefix = opts.prefix ?? "/api/proxy";
  let res: Response;
  try {
    res = await f(`${prefix}/${path.replace(/^\//, "")}`, {
      method: opts.method ?? "GET",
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

  if (!res.ok) {
    const e = (json as ApiErrorBody | null)?.error;
    throw new ApiError(res.status, e?.code ?? "UNKNOWN", e?.message ?? `Request failed (${res.status})`, e?.details ?? []);
  }
  if (json && typeof json === "object" && "data" in json) return json as ApiEnvelope<T>;
  return { data: json as T };
}

export async function api<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  return (await apiRaw<T>(path, opts)).data;
}

export const newIdempotencyKey = (): string =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`;

/** Human-friendly message for any thrown value. */
export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  if (e instanceof Error) return e.message;
  return "Something went wrong. Please try again.";
}
