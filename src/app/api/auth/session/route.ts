import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_AT, COOKIE_CTX, COOKIE_RT, decodeCtx } from "@/lib/server/session";

export const dynamic = "force-dynamic";

/** Returns the signed session context (user + memberships). Never returns tokens. */
export async function GET(req: NextRequest) {
  const hasTokens = Boolean(req.cookies.get(COOKIE_RT)?.value || req.cookies.get(COOKIE_AT)?.value);
  const ctx = hasTokens ? decodeCtx(req.cookies.get(COOKIE_CTX)?.value) : null;
  return NextResponse.json({ data: ctx }, { headers: { "Cache-Control": "no-store" } });
}
