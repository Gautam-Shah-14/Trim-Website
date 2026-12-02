import { NextResponse, type NextRequest } from "next/server";
import { registerOwnerSchema, toRegisterOwnerPayload, fieldErrors } from "@/lib/validators";
import { callUpstream, errorJson } from "@/lib/server/upstream";
import { clientIp } from "@/lib/server/auth";
import { isSameOrigin, setCtxCookie, setTokenCookies } from "@/lib/server/session";
import { isWaitlistMode } from "@/lib/launch";
import type { AuthResult } from "@/lib/types";

export const dynamic = "force-dynamic";

function bad(status: number, code: string, message: string, details?: { field: string; issue: string }[]) {
  return NextResponse.json(errorJson(status, code, message, details).json, { status });
}

/**
 * Re-validates server-side (never trust the browser) and calls POST /auth/register-owner, which
 * returns an AuthResult (tokens + user + memberships + salon), so the owner is signed in directly.
 */
export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return bad(403, "FORBIDDEN", "Cross-origin request blocked.");
  // Pre-launch: salons join the waitlist instead of registering (NEXT_PUBLIC_WAITLIST_MODE=1).
  if (isWaitlistMode()) {
    return NextResponse.json(
      { error: { code: "CONFLICT", message: "Trim is not open for registration yet. Join the waitlist instead.", reason: "WAITLIST_MODE" } },
      { status: 409 },
    );
  }
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return bad(422, "VALIDATION_FAILED", "Invalid JSON body.");
  }
  const parsed = registerOwnerSchema.safeParse(raw);
  if (!parsed.success) {
    const fe = fieldErrors(parsed.error);
    return bad(422, "VALIDATION_FAILED", "Please check the highlighted fields.", Object.entries(fe).map(([field, issue]) => ({ field, issue })));
  }

  const turnstileToken = typeof (raw as Record<string, unknown>)?.turnstileToken === "string" ? (raw as Record<string, unknown>).turnstileToken : undefined;
  const reg = await callUpstream({ method: "POST", path: "auth/register-owner", body: { ...toRegisterOwnerPayload(parsed.data), ...(turnstileToken ? { turnstileToken } : {}) }, ip: clientIp(req) });
  const data = (reg.json as { data?: AuthResult } | null)?.data;
  if (reg.status >= 300 || !data) return NextResponse.json(reg.json, { status: reg.status, headers: reg.headers });

  const signedIn = Boolean(data.accessToken && data.refreshToken);
  const res = NextResponse.json({ data: { registered: true, signedIn, user: data.user, memberships: data.memberships, salon: data.salon } }, { status: 201 });
  if (signedIn) {
    setTokenCookies(res, { accessToken: data.accessToken, refreshToken: data.refreshToken });
    setCtxCookie(res, { user: data.user, memberships: data.memberships });
  }
  return res;
}
