import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextResponse } from "next/server";
import { getServerEnv } from "../env";
import type { SessionInfo } from "../types";

/**
 * BFF session storage. Tokens live in httpOnly cookies so page JS can never read them.
 *  - trim_at  : access JWT (15 min)
 *  - trim_rt  : opaque refresh token (30 d), scoped to /api
 *  - trim_ctx : signed, non-secret {user, memberships} so the UI can render without a round trip
 */
export const COOKIE_AT = "trim_at";
export const COOKIE_RT = "trim_rt";
export const COOKIE_CTX = "trim_ctx";

const ACCESS_MAX_AGE = 15 * 60;
const REFRESH_MAX_AGE = 30 * 24 * 60 * 60;

function sign(payload: string): string {
  return createHmac("sha256", getServerEnv().SESSION_SECRET).update(payload).digest("base64url");
}

export function encodeCtx(info: SessionInfo): string {
  const payload = Buffer.from(JSON.stringify(info)).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function decodeCtx(value: string | undefined): SessionInfo | null {
  if (!value) return null;
  const [payload, sig] = value.split(".");
  if (!payload || !sig) return null;
  const expected = sign(payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as SessionInfo;
  } catch {
    return null;
  }
}

function base() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: getServerEnv().COOKIE_SECURE === "1",
  };
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export function setTokenCookies(res: NextResponse, t: TokenPair): void {
  res.cookies.set(COOKIE_AT, t.accessToken, { ...base(), path: "/", maxAge: ACCESS_MAX_AGE });
  res.cookies.set(COOKIE_RT, t.refreshToken, { ...base(), path: "/api", maxAge: REFRESH_MAX_AGE });
}

export function setCtxCookie(res: NextResponse, info: SessionInfo): void {
  res.cookies.set(COOKIE_CTX, encodeCtx(info), { ...base(), path: "/", maxAge: REFRESH_MAX_AGE });
}

export function clearSessionCookies(res: NextResponse): void {
  res.cookies.set(COOKIE_AT, "", { ...base(), path: "/", maxAge: 0 });
  res.cookies.set(COOKIE_RT, "", { ...base(), path: "/api", maxAge: 0 });
  res.cookies.set(COOKIE_CTX, "", { ...base(), path: "/", maxAge: 0 });
}

/** CSRF defence in depth on top of SameSite=Lax: mutating requests must come from our own origin. */
export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === (req.headers.get("x-forwarded-host") ?? req.headers.get("host"));
  } catch {
    return false;
  }
}
