/**
 * Pre-launch switch. `NEXT_PUBLIC_WAITLIST_MODE` (default "1"):
 *   "1" = Trim is not live yet. Every salon CTA points to /waitlist, /register redirects there and
 *         the registration BFF route refuses new owners.
 *   "0" = launch day. The original registration flow and "Register your salon" CTAs come back.
 * NEXT_PUBLIC_* is inlined at build time, so flipping it needs a rebuild/redeploy.
 */
export function isWaitlistMode(): boolean {
  return process.env.NEXT_PUBLIC_WAITLIST_MODE !== "0";
}
