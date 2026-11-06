import { NextResponse, type NextRequest } from "next/server";
import { callUpstream } from "@/lib/server/upstream";
import { clientIp } from "@/lib/server/auth";
import { COOKIE_AT, COOKIE_RT, clearSessionCookies, isSameOrigin } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Cross-origin request blocked." } }, { status: 403 });
  }
  const rt = req.cookies.get(COOKIE_RT)?.value;
  const at = req.cookies.get(COOKIE_AT)?.value;
  if (rt) {
    // Best effort: revoke the session server-side; always clear cookies regardless.
    await callUpstream({ method: "POST", path: "auth/logout", body: { refreshToken: rt }, accessToken: at, ip: clientIp(req) }).catch(() => null);
  }
  const res = NextResponse.json({ data: { ok: true } });
  clearSessionCookies(res);
  return res;
}
