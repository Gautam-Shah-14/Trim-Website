import "server-only";
import { getServerEnv, isMockMode } from "../env";
import { buildUpstreamHeaders } from "../upstream-headers";
import { mockHandle } from "../mock/handler";

export interface UpstreamResult {
  status: number;
  json: unknown;
  /** Rate-limit related response headers worth passing to the browser (Retry-After, RateLimit-*). */
  headers?: Record<string, string>;
}

const PASS_HEADERS = ["retry-after", "ratelimit-limit", "ratelimit-remaining", "ratelimit-reset"];

export interface UpstreamRequest {
  method: string;
  /** Path after the /v1 base, e.g. "salons/123/subscription". */
  path: string;
  query?: string;
  body?: unknown;
  accessToken?: string;
  idempotencyKey?: string;
  ip?: string;
}

/** Single choke point for every call to the Trim API (real or mock). */
export async function callUpstream(r: UpstreamRequest): Promise<UpstreamResult> {
  if (isMockMode()) return mockHandle(r);

  const base = (process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000/v1").replace(/\/$/, "");
  // The visitor IP travels in X-Trim-Client-IP (trusted by the API only with the BFF key), not X-Forwarded-For.
  const headers = buildUpstreamHeaders({
    hasBody: r.body !== undefined,
    accessToken: r.accessToken,
    idempotencyKey: r.idempotencyKey,
    ip: r.ip,
    bffSecret: getServerEnv().BFF_SHARED_SECRET,
  });

  try {
    const res = await fetch(`${base}/${r.path}${r.query ? `?${r.query}` : ""}`, {
      method: r.method,
      headers,
      body: r.body !== undefined ? JSON.stringify(r.body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    let json: unknown = null;
    if (res.status !== 204) {
      try {
        json = await res.json();
      } catch {
        json = null;
      }
    }
    const passed: Record<string, string> = {};
    for (const h of PASS_HEADERS) {
      const v = res.headers.get(h);
      if (v) passed[h] = v;
    }
    return { status: res.status, json, ...(Object.keys(passed).length ? { headers: passed } : {}) };
  } catch {
    return {
      status: 502,
      json: { error: { code: "UPSTREAM_UNAVAILABLE", message: "The Trim service is unreachable right now. Please try again shortly." } },
    };
  }
}

export function errorJson(status: number, code: string, message: string, details?: { field: string; issue: string }[]): UpstreamResult {
  return { status, json: { error: { code, message, ...(details ? { details } : {}) } } };
}
