/**
 * Pure helpers for the BFF to API hop (no secrets are read here; the caller passes them in).
 *
 * Contract with the API: every upstream request carries
 *   X-Trim-BFF-Key:   <BFF_SHARED_SECRET>   (proves the call comes from the website server)
 *   X-Trim-Client-IP: <visitor ip>          (so the API rate-limits each visitor separately)
 * Visitors must never be able to set either header themselves.
 */
import { isIP } from "node:net";

export const BFF_KEY_HEADER = "X-Trim-BFF-Key";
export const CLIENT_IP_HEADER = "X-Trim-Client-IP";

/** Returns a copy of the incoming headers without any client-supplied `X-Trim-*` header. */
export function stripTrimHeaders(incoming: Headers): Headers {
  const out = new Headers(incoming);
  for (const name of [...out.keys()]) {
    if (name.toLowerCase().startsWith("x-trim-")) out.delete(name);
  }
  return out;
}

/** Valid IPv4/IPv6 literal (no port, no brackets), otherwise null. */
export function validIp(value: string | null | undefined): string | null {
  const v = value?.trim();
  if (!v) return null;
  return isIP(v) !== 0 ? v : null;
}

/**
 * Visitor IP from the platform-set headers. On Vercel the first `x-forwarded-for` entry (or
 * `x-real-ip`) is written by Vercel itself, so it is the connecting client. Anything that is not a
 * real IP address is dropped (the header is then simply omitted upstream).
 */
export function visitorIp(incoming: Headers): string | undefined {
  const safe = stripTrimHeaders(incoming);
  const first = safe.get("x-forwarded-for")?.split(",")[0];
  return validIp(first) ?? validIp(safe.get("x-real-ip")) ?? undefined;
}

export interface UpstreamHeaderInput {
  hasBody: boolean;
  accessToken?: string;
  idempotencyKey?: string;
  /** Visitor IP as derived by `visitorIp`; re-validated here. */
  ip?: string;
  bffSecret: string;
}

/** Builds the complete header set for an upstream request. Never copies incoming headers. */
export function buildUpstreamHeaders(i: UpstreamHeaderInput): Record<string, string> {
  const headers: Record<string, string> = { Accept: "application/json", [BFF_KEY_HEADER]: i.bffSecret };
  if (i.hasBody) headers["Content-Type"] = "application/json";
  if (i.accessToken) headers.Authorization = `Bearer ${i.accessToken}`;
  if (i.idempotencyKey) headers["Idempotency-Key"] = i.idempotencyKey;
  const ip = validIp(i.ip);
  if (ip) headers[CLIENT_IP_HEADER] = ip;
  return headers;
}
