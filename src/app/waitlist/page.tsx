import type { Metadata } from "next";
import Link from "next/link";
import { TrialTerms } from "@/components/TrialTerms";
import { WaitlistForm } from "@/components/WaitlistForm";
import { FaceIcon, WalletIcon } from "@/components/Icons";
import { FOUNDING } from "@/content/founding-terms";
import { DEFAULT_PLANS, formatINR } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "Join the waitlist",
  description:
    "Trim is coming soon. Join the founding-salon waitlist: founding salons get a 2-month free trial, starting from their first login after launch. Free to join, no card needed.",
  alternates: { canonical: "/waitlist" },
  openGraph: {
    title: "Join the Trim waitlist. Be a founding salon.",
    description: "Founding salons get a 2-month free trial, starting from their first login after launch. Free to join, no card needed.",
    url: "/waitlist",
  },
  twitter: {
    title: "Join the Trim waitlist. Be a founding salon.",
    description: "Founding salons get a 2-month free trial, starting from their first login after launch.",
  },
};

export default function WaitlistPage() {
  const plans = DEFAULT_PLANS.filter((p) => p.code === "starter" || p.code === "pro");
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Coming soon</span>
          <h1>{FOUNDING.heading}</h1>
          <p className="lede">{FOUNDING.offer}</p>
          <TrialTerms />
        </div>
      </section>

      <section className="section" aria-label="Waitlist form">
        <div className="container waitlist-grid">
          <div className="card">
            <WaitlistForm />
          </div>
          <aside className="waitlist-aside" aria-labelledby="wl-pricing-h">
            <div className="card flat">
              <h2 id="wl-pricing-h" className="card-title">Pricing</h2>
              <ul className="price-list">
                {plans.map((p) => (
                  <li key={p.code}><span>{p.name}</span><strong>{formatINR(p.priceMonthlyPaise)} a month</strong></li>
                ))}
              </ul>
              <p className="small muted">{FOUNDING.pricesFromLaunch} The founding-salon trial is on Starter.</p>
              <Link href="/pricing" className="btn btn-secondary btn-sm">See pricing</Link>
            </div>
            <div className="card flat">
              <div className="icon-tile"><FaceIcon /></div>
              <h3>Photos stay on the phone</h3>
              <p className="muted small">The face-shape suggestion runs on the customer&apos;s device. The photo is never uploaded to Trim.</p>
            </div>
            <div className="card flat">
              <div className="icon-tile"><WalletIcon /></div>
              <h3>Customers pay the salon</h3>
              <p className="muted small">Trim only records how the customer paid on the bill. Questions first? <Link href="/contact">Talk to us</Link>.</p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
