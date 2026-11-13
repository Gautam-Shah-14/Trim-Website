import type { NextConfig } from "next";
import { LEGAL_REDIRECTS } from "./src/lib/legal";

const isDev = process.env.NODE_ENV !== "production";

// CSP notes: Next.js inlines small bootstrap scripts and we ship a tiny pre-paint
// theme script, so 'unsafe-inline' is kept for script-src (static pages cannot use
// per-request nonces). Everything else is locked to self + Razorpay Checkout.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://checkout.razorpay.com${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.razorpay.com",
  "font-src 'self' data:",
  "connect-src 'self' https://*.razorpay.com" + (isDev ? " ws:" : ""),
  "frame-src https://api.razorpay.com https://checkout.razorpay.com",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self)" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  async redirects() {
    const legal = LEGAL_REDIRECTS.map((r) => ({ ...r, permanent: true }));
    // Pre-launch (NEXT_PUBLIC_WAITLIST_MODE unset or "1"): no registration, salons join the waitlist.
    // Temporary (307) so search engines and browsers forget it after launch (flag "0").
    const waitlist = process.env.NEXT_PUBLIC_WAITLIST_MODE !== "0"
      ? [{ source: "/register", destination: "/waitlist", permanent: false }]
      : [];
    return [...legal, ...waitlist];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
