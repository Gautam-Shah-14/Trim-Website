import { NextResponse, type NextRequest } from "next/server";
import { callUpstream } from "@/lib/server/upstream";
import { refreshTokens, clientIp } from "@/lib/server/auth";
import { COOKIE_AT, COOKIE_CTX, COOKIE_RT, decodeCtx, setCtxCookie, setTokenCookies } from "@/lib/server/session";
import type { SessionInfo } from "@/lib/types";

export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };

/**
 * Returns the signed session context (user + memberships). Never returns tokens.
 * If the context cookie is missing or invalid but tokens exist, it is rebuilt from GET /me.
 */
export async function GET(req: NextRequest) {
  const rt = req.cookies.get(COOKIE_RT)?.value;
  let at = req.cookies.get(COOKIE_AT)?.value;
  if (!rt && !at) return NextResponse.json({ data: null }, { headers: noStore });

  const ctx = decodeCtx(req.cookies.get(COOKIE_CTX)?.value);
  if (ctx) return NextResponse.json({ data: ctx }, { headers: noStore });

  let rotated = null;
  if (!at && rt) {
    rotated = await refreshTokens(rt, clientIp(req));
    at = rotated?.accessToken;
  }
  if (!at) return NextResponse.json({ data: null }, { headers: noStore });

  const me = await callUpstream({ method: "GET", path: "me", accessToken: at, ip: clientIp(req) });
  const info = (me.json as { data?: SessionInfo } | null)?.data;
  if (me.status !== 200 || !info?.user) return NextResponse.json({ data: null }, { headers: noStore });

  const res = NextResponse.json({ data: { user: info.user, memberships: info.memberships ?? [] } }, { headers: noStore });
  setCtxCookie(res, { user: info.user, memberships: info.memberships ?? [] });
  if (rotated) setTokenCookies(res, rotated);
  return res;
}
