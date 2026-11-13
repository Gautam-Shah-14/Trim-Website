import { NextResponse, type NextRequest } from "next/server";
import { fieldErrors, waitlistSchema } from "@/lib/validators";
import { callUpstream, errorJson, type UpstreamResult } from "@/lib/server/upstream";
import { clientIp } from "@/lib/server/auth";
import { isSameOrigin } from "@/lib/server/session";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 8 * 1024;

function json(r: UpstreamResult) {
  return NextResponse.json(r.json, { status: r.status, headers: r.headers });
}

/** GET /api/waitlist -> GET /v1/waitlist/status ({ open }). */
export async function GET(req: NextRequest) {
  return json(await callUpstream({ method: "GET", path: "waitlist/status", ip: clientIp(req) }));
}

/**
 * POST /api/waitlist -> POST /v1/waitlist. Re-validates with the same zod schema as the browser,
 * drops honeypot hits without calling the API (and answers like a success so bots learn nothing),
 * then forwards with the BFF key and the visitor IP (callUpstream). 201/409/422/429 pass through,
 * including Retry-After.
 */
export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) return json(errorJson(403, "FORBIDDEN", "Cross-origin request blocked."));
  const text = await req.text();
  if (text.length > MAX_BODY_BYTES) return json(errorJson(413, "VALIDATION_FAILED", "Request body too large."));
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return json(errorJson(422, "VALIDATION_FAILED", "Invalid JSON body."));
  }
  const parsed = waitlistSchema.safeParse(raw);
  if (!parsed.success) {
    const fe = fieldErrors(parsed.error);
    return json(errorJson(422, "VALIDATION_FAILED", "Please check the highlighted fields.", Object.entries(fe).map(([field, issue]) => ({ field, issue }))));
  }
  const { phone, ...rest } = parsed.data;
  if (rest.website) {
    return NextResponse.json({ data: { status: "joined", founding: true, createdAt: new Date().toISOString() } }, { status: 201 });
  }
  const body = { ...rest, website: "", source: "website" as const, ...(phone ? { phone } : {}) };
  return json(await callUpstream({ method: "POST", path: "waitlist", body, ip: clientIp(req) }));
}
