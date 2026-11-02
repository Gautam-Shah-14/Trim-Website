import { NextResponse, type NextRequest } from "next/server";
import { loginSchema, fieldErrors } from "@/lib/validators";
import { callUpstream, errorJson } from "@/lib/server/upstream";
import { clientIp } from "@/lib/server/auth";
import { isSameOrigin, setCtxCookie, setTokenCookies } from "@/lib/server/session";
import type { Membership, User } from "@/lib/types";

export const dynamic = "force-dynamic";

function bad(status: number, code: string, message: string, details?: { field: string; issue: string }[]) {
  return NextResponse.json(errorJson(status, code, message, details).json, { status });
}

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return bad(403, "FORBIDDEN", "Cross-origin request blocked.");
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return bad(422, "VALIDATION_FAILED", "Invalid JSON body.");
  }
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    const fe = fieldErrors(parsed.error);
    return bad(422, "VALIDATION_FAILED", "Please check the highlighted fields.", Object.entries(fe).map(([field, issue]) => ({ field, issue })));
  }

  const up = await callUpstream({
    method: "POST",
    path: "auth/login",
    body: { ...parsed.data, deviceLabel: "website", client: "website" },
    ip: clientIp(req),
  });
  const data = (up.json as { data?: { accessToken: string; refreshToken: string; user: User; memberships: Membership[] } } | null)?.data;
  if (up.status !== 200 || !data) return NextResponse.json(up.json, { status: up.status });

  const res = NextResponse.json({ data: { user: data.user, memberships: data.memberships } });
  setTokenCookies(res, { accessToken: data.accessToken, refreshToken: data.refreshToken });
  setCtxCookie(res, { user: data.user, memberships: data.memberships });
  return res;
}
