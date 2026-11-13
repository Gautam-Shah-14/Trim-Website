import Image from "next/image";
import Link from "next/link";
import { WAITLIST_CTA } from "@/content/founding-terms";
import { isWaitlistMode } from "@/lib/launch";
import { LEGAL_LIST } from "@/lib/legal";
import { NAV, POLICY_LINKS, SITE } from "@/lib/site";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Image className="theme-light-only" src="/brand/lockup-light.png" alt="Trim" width={120} height={31} style={{ height: 31, width: "auto" }} />
            <Image className="theme-dark-only" src="/brand/lockup-dark.png" alt="Trim" width={120} height={31} style={{ height: 31, width: "auto" }} />
            <p className="muted small" style={{ marginTop: 16, maxWidth: "38ch" }}>
              Salon bookings, QR check-in and billing. Customers pay the salon directly; Trim never handles those payments.
            </p>
            <p className="small" style={{ marginTop: 12 }}>
              <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
            </p>
          </div>
          <div>
            <h2>Product</h2>
            <ul>
              {NAV.filter((n) => n.href !== "/").map((n) => (
                <li key={n.href}><Link href={n.href}>{n.label}</Link></li>
              ))}
              {isWaitlistMode()
                ? <li><Link href={WAITLIST_CTA.href}>{WAITLIST_CTA.label}</Link></li>
                : <li><Link href="/register">Register your salon</Link></li>}
              <li><Link href="/login">Owner sign in</Link></li>
            </ul>
          </div>
          <div>
            <h2>Legal</h2>
            <ul>
              {LEGAL_LIST.map((l) => (
                <li key={l.url}><a href={l.url} rel="noopener">{l.label}</a></li>
              ))}
              {POLICY_LINKS.map((p) => (
                <li key={p.slug}><Link href={`/legal/${p.slug}`}>{p.title}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h2>About</h2>
            <p className="small muted">
              {SITE.byline}. <a href={SITE.parentUrl} rel="noopener">tokenburners.co.in</a>
            </p>
            <p className="small muted">{SITE.gstNote}</p>
          </div>
        </div>
        <div className="footer-bottom">
          <span>&copy; {new Date().getFullYear()} Trim by TokenBurners. All rights reserved.</span>
          <a className="tb-lockup" href={SITE.parentUrl} rel="noopener">
            A TokenBurners product
          </a>
        </div>
      </div>
    </footer>
  );
}
