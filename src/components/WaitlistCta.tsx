import Link from "next/link";
import type { CSSProperties } from "react";
import { WAITLIST_CTA } from "@/content/founding-terms";
import { isWaitlistMode } from "@/lib/launch";

/**
 * The salon call to action. Pre-launch (NEXT_PUBLIC_WAITLIST_MODE=1): "Join the waitlist" with the
 * "Get notified when Trim is ready." line directly under it. Launch day (=0): the original
 * "Register your salon" button (or `launchHref`, e.g. a plan-specific register link).
 */
export function WaitlistCta({
  className = "btn btn-primary",
  style,
  noteStyle,
  launchLabel = "Register your salon",
  launchHref = "/register",
  block = false,
}: {
  className?: string;
  style?: CSSProperties;
  noteStyle?: CSSProperties;
  launchLabel?: string;
  launchHref?: string;
  block?: boolean;
}) {
  if (!isWaitlistMode()) {
    return <Link href={launchHref} className={className} style={style}>{launchLabel}</Link>;
  }
  return (
    <div className={`cta-stack${block ? " cta-stack--block" : ""}`}>
      <Link href={WAITLIST_CTA.href} className={className} style={style}>{WAITLIST_CTA.label}</Link>
      <span className="cta-note" style={noteStyle}>{WAITLIST_CTA.note}</span>
    </div>
  );
}
