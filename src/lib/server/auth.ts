import "server-only";
import type { NextRequest } from "next/server";
import { visitorIp } from "../upstream-headers";
import { callUpstream } from "./upstream";
import type { TokenPair } from "./session";

/**
 * Single-flight refresh: concurrent proxy calls that all find an expired access token share ONE
 * refresh request, so refresh-token rotation (with reuse detection) is not tripped.
 * Per-process only; on serverless a rare cross-instance race can still force a re-login.
 */
const inflight = new Map<string, Promise<TokenPair | null>>();

export function refreshTokens(refreshToken: string, ip?: string): Promise<TokenPair | null> {
  const existing = inflight.get(refreshToken);
  if (existing) return existing;
  const p = (async () => {
    const res = await callUpstream({ method: "POST", path: "auth/refresh", body: { refreshToken }, ip });
    const data = (res.json as { data?: Partial<TokenPair> } | null)?.data;
    if (res.status === 200 && data?.accessToken && data.refreshToken) {
      return { accessToken: data.accessToken, refreshToken: data.refreshToken };
    }
    return null;
  })().finally(() => setTimeout(() => inflight.delete(refreshToken), 5000));
  inflight.set(refreshToken, p);
  return p;
}

export function clientIp(req: NextRequest | Request): string | undefined {
  return visitorIp(req.headers);
}
