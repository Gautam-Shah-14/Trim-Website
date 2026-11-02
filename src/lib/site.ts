export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

export const SITE = {
  name: "Trim",
  tagline: "Salon bookings, QR check-in and billing in one place",
  description:
    "Trim helps salons run bookings, QR check-in, billing and staff in one place, and helps customers find a salon, get an on-device hairstyle suggestion and book in minutes.",
  operator: "Gautam Shah (sole proprietor), trading as Trim by TokenBurners",
  email: "connect@tokenburners.co.in",
  parentName: "TokenBurners",
  parentUrl: "https://tokenburners.co.in",
  gstNote: "Subscription receipts are issued. Trim is not GST-registered at this time.",
} as const;

export const NAV = [
  { href: "/", label: "Home" },
  { href: "/for-salons", label: "For salons" },
  { href: "/pricing", label: "Pricing" },
  { href: "/download", label: "Download" },
  { href: "/contact", label: "Contact" },
] as const;

export const POLICY_LINKS = [
  { slug: "terms", title: "Terms of Service" },
  { slug: "privacy", title: "Privacy Policy" },
  { slug: "refund-cancellation", title: "Refund & Cancellation" },
  { slug: "payments", title: "Payments disclaimer" },
  { slug: "ai-suggestions", title: "AI suggestion disclaimer" },
  { slug: "reviews", title: "Review policy" },
  { slug: "cookies", title: "Cookies notice" },
] as const;

export function absoluteUrl(path = "/"): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
