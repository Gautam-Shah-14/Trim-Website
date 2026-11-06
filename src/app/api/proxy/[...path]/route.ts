import { NextResponse, type NextRequest } from "next/server";
import type { ZodType } from "zod";
import { callUpstream, errorJson, type UpstreamResult } from "@/lib/server/upstream";
import { clientIp, refreshTokens } from "@/lib/server/auth";
import { COOKIE_AT, COOKIE_RT, clearSessionCookies, isSameOrigin, setTokenCookies } from "@/lib/server/session";
import { checkoutSchema, contactSchema, fieldErrors, leadSchema, planEditSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

/**
 * Thin BFF proxy: attaches the httpOnly access token, transparently refreshes once on 401,
 * validates known write bodies with zod, and only forwards an allow-list of API areas.
 *
 * Rate limiting: the real limits (login 10/15min, 300 req/min/IP) are enforced by the API; we pass
 * the client IP along. Add Vercel Firewall / WAF rate rules in front of /api/* before launch.
 */
const ALLOWED = [/^plans(\/|$)/, /^contact$/, /^me(\/|$)/, /^salons\/[\w-]+(\/|$)/, /^admin\//, /^sales\//];
const MAX_BODY_BYTES = 64 * 1024;

type Ctx = { params: Promise<{ path: string[] }> };

const BODY_SCHEMAS: { test: (m: string, p: string) => boolean; schema: ZodType }[] = [
  { test: (m, p) => m === "POST" && p === "contact", schema: contactSchema },
  { test: (m, p) => m === "POST" && /^salons\/[\w-]+\/subscription\/checkout$/.test(p), schema: checkoutSchema },
  { test: (m, p) => m === "POST" && p === "sales/leads", schema: leadSchema },
  { test: (m, p) => m === "PATCH" && /^admin\/plans\/[\w-]+$/.test(p), schema: planEditSchema },
];

function json(r: UpstreamResult) {
  const init = { status: r.status, headers: r.headers };
  return r.status === 204 ? new NextResponse(null, init) : NextResponse.json(r.json, init);
}

async function handle(req: NextRequest, ctx: Ctx) {
  const { path: segs } = await ctx.params;
  const path = segs.map(decodeURIComponent).join("/");
  const method = req.method.toUpperCase();

  if (!ALLOWED.some((re) => re.test(path)) || segs.some((s) => s === ".." || s === ".")) {
    return json(errorJson(404, "NOT_FOUND", "Not found."));
  }
  const mutating = method !== "GET" && method !== "HEAD";
  if (mutating && !isSameOrigin(req)) return json(errorJson(403, "FORBIDDEN", "Cross-origin request blocked."));

  let body: unknown;
  if (mutating) {
    const text = await req.text();
    if (text.length > MAX_BODY_BYTES) return json(errorJson(413, "VALIDATION_FAILED", "Request body too large."));
    if (text) {
      try {
        body = JSON.parse(text);
      } catch {
        return json(errorJson(422, "VALIDATION_FAILED", "Invalid JSON body."));
      }
    }
    const rule = BODY_SCHEMAS.find((r) => r.test(method, path));
    if (rule) {
      const parsed = rule.schema.safeParse(body);
      if (!parsed.success) {
        const fe = fieldErrors(parsed.error);
        return json(errorJson(422, "VALIDATION_FAILED", "Please check the highlighted fields.", Object.entries(fe).map(([field, issue]) => ({ field, issue }))));
      }
      body = parsed.data;
    }
  }

  const rt = req.cookies.get(COOKIE_RT)?.value;
  let at = req.cookies.get(COOKIE_AT)?.value;
  let rotated: { accessToken: string; refreshToken: string } | null = null;
  const ip = clientIp(req);
  const base = {
    method,
    path,
    query: req.nextUrl.searchParams.toString() || undefined,
    body,
    idempotencyKey: req.headers.get("idempotency-key") ?? undefined,
    ip,
  };

  if (!at && rt) {
    rotated = await refreshTokens(rt, ip);
    at = rotated?.accessToken;
  }
  let result = await callUpstream({ ...base, accessToken: at });
  if (result.status === 401 && rt && !rotated) {
    rotated = await refreshTokens(rt, ip);
    if (rotated) result = await callUpstream({ ...base, accessToken: rotated.accessToken });
  }

  const res = json(result);
  if (rotated) setTokenCookies(res, rotated);
  else if (result.status === 401 && rt) clearSessionCookies(res);
  return res;
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
