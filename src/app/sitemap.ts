import type { MetadataRoute } from "next";
import { POLICIES } from "@/content/policies";
import { isWaitlistMode } from "@/lib/launch";
import { absoluteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["/", "/for-salons", "/pricing", isWaitlistMode() ? "/waitlist" : "/register", "/download", "/contact"];
  // Only the short Trim notices are hosted here; terms, privacy and cookies redirect to tokenburners.co.in.
  return [
    ...pages.map((p) => ({ url: absoluteUrl(p), changeFrequency: "monthly" as const, priority: p === "/" ? 1 : 0.8 })),
    ...POLICIES.map((p) => ({ url: absoluteUrl(`/legal/${p.slug}`), changeFrequency: "yearly" as const, priority: 0.3 })),
  ];
}
