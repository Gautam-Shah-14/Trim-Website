import { NextResponse, type NextRequest } from "next/server";
import { registerOwnerSchema, toRegisterOwnerPayload, fieldErrors } from "@/lib/validators";
import { callUpstream, errorJson } from "@/lib/server/upstream";
import { clientIp } from "@/lib/server/auth";
import { isSameOrigin, setCtxCookie, setTokenCookies } from "@/lib/server/session";
import type { Membership, User } from "@/lib/types";

export const dynamic = "force-dynamic";

function bad(status: number, code: string, message: string, details?: { field: string; issue: string }[]) {
  return NextResponse.json(errorJson(status, code, message, details).json, { status });
}

/** Re-validates server-side (never trust the browser), registers, then signs the new owner in. */
export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return bad(403, "FORBIDDEN", "Cross-origin request blocked.");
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

  const ip = clientIp(req);
  const reg = await callUpstream({ method: "POST", path: "auth/register-owner", body: toRegisterOwnerPayload(parsed.data), ip });
  if (reg.status >= 300) return NextResponse.json(reg.json, { status: reg.status });

  const login = await callUpstream({
    method: "POST",
    path: "auth/login",
    body: { identifier: parsed.data.email, password: parsed.data.password, deviceLabel: "website", client: "website" },
    ip,
  });
  const data = (login.json as { data?: { accessToken: string; refreshToken: string; user: User; memberships: Membership[] } } | null)?.data;
  if (login.status !== 200 || !data) {
    // Account exists but auto sign-in failed: let the user sign in manually.
    return NextResponse.json({ data: { registered: true, signedIn: false } }, { status: 201 });
  }
  const res = NextResponse.json({ data: { registered: true, signedIn: true, user: data.user, memberships: data.memberships } }, { status: 201 });
  setTokenCookies(res, { accessToken: data.accessToken, refreshToken: data.refreshToken });
  setCtxCookie(res, { user: data.user, memberships: data.memberships });
  return res;
}
