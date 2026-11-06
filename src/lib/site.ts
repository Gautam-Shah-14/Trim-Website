export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

export const SITE = {
  name: "Trim",
  tagline: "Salon bookings, QR check-in and billing in one place",
  description:
    "Trim helps salons run bookings, QR check-in, billing and staff in one place, and helps customers find a salon, get an on-device hairstyle suggestion and book in minutes.",
  byline: "Trim by TokenBurners",
  email: "connect@tokenburners.co.in",
  parentName: "TokenBurners",
  parentUrl: "https://tokenburners.co.in",
  gstNote: "Receipts issued; not GST-registered at this time.",
} as const;

export const NAV = [
  { href: "/", label: "Home" },
  { href: "/for-salons", label: "For salons" },
  { href: "/pricing", label: "Pricing" },
  { href: "/download", label: "Download" },
  { href: "/contact", label: "Contact" },
] as const;

/** Short Trim notices hosted on this site. Terms, privacy and cookies live on tokenburners.co.in (see legal.ts). */
export const POLICY_LINKS = [
  { slug: "refund-cancellation", title: "Refund and cancellation" },
  { slug: "payments", title: "Payments notice" },
  { slug: "ai-suggestions", title: "AI suggestion notice" },
  { slug: "reviews", title: "Review guidelines" },
] as const;

export function absoluteUrl(path = "/"): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
