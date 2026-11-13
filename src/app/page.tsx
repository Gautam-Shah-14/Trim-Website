import type { Metadata } from "next";
import Link from "next/link";
import { CustomerPhone, CustomerQrPhone, DesktopDashboard, SalonScanPhone } from "@/components/Mockups";
import {
  CalendarIcon, ChartIcon, FaceIcon, QrIcon, ReceiptIcon, ShieldIcon, UsersIcon, WalletIcon,
} from "@/components/Icons";
import { WaitlistCta } from "@/components/WaitlistCta";
import { FOUNDING } from "@/content/founding-terms";
import { isWaitlistMode } from "@/lib/launch";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: `Trim: ${SITE.tagline}` },
  description: SITE.description,
  alternates: { canonical: "/" },
};

const features = [
  { icon: CalendarIcon, title: "Bookings without double-booking", text: "Each stylist's calendar is protected by the database itself, so two customers can never hold the same time with the same person." },
  { icon: QrIcon, title: "QR check-in", text: "Customers show a QR code; your staff scan it. A second scan, the wrong salon or a code outside the booking window is clearly refused." },
  { icon: ReceiptIcon, title: "Quick billing", text: "Build a bill from the services done, add a discount and record how the customer paid: cash, card, UPI or others you enable." },
  { icon: UsersIcon, title: "Staff and roles", text: "Owners, managers, receptionists and stylists see only what their role allows. Pro lets you design custom roles." },
  { icon: ChartIcon, title: "Know your numbers", text: "Starter shows the essentials. Pro adds per-service, per-staff and busy-hour views, plus CSV export." },
  { icon: WalletIcon, title: "Your money stays yours", text: "Customers pay you at the salon. Trim only records the payment method on the bill and never touches that money." },
];

export default function HomePage() {
  const waitlist = isWaitlistMode();
  return (
    <>
      <section className="hero">
        <div className="container">
          <div className="reveal">
            <span className="chip chip--amber">For salons and the people who visit them</span>
            <h1 style={{ marginTop: 18 }}>
              Fewer gaps in the diary. <em>More time on the chair.</em>
            </h1>
            <p className="lede">
              Trim is a booking and salon-operations platform. Customers find a salon, get a hairstyle idea from their own phone and book in a few taps. Salons run the day from an app, and from a desktop dashboard on Pro.
            </p>
            <div className="btn-row">
              <WaitlistCta />
              <Link href="/pricing" className="btn btn-secondary">See pricing</Link>
            </div>
            {waitlist ? (
              <p className="hero-note">
                {FOUNDING.offer} {FOUNDING.cardNote} <Link href="/waitlist#terms">Trial terms</Link>
              </p>
            ) : (
              <p className="hero-note">Every new salon starts with a 14-day trial. Salon accounts are reviewed before they go live.</p>
            )}
          </div>
          <div aria-hidden={false}>
            <div className="mock-stage float">
              <CustomerPhone />
              <SalonScanPhone />
            </div>
            <p className="caption">Illustrative screens: the customer app and the salon app.</p>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="trust-h">
        <div className="container">
          <h2 id="trust-h" className="sr-only">Principles</h2>
          <div className="grid grid-3">
            <div className="card flat">
              <div className="icon-tile"><FaceIcon /></div>
              <h3>Photos stay on the phone</h3>
              <p className="muted">The face-shape suggestion runs on the customer&apos;s device. The photo is never uploaded to Trim.</p>
            </div>
            <div className="card flat">
              <div className="icon-tile"><WalletIcon /></div>
              <h3>Customers pay the salon</h3>
              <p className="muted">No online customer payments and no payouts. Razorpay is used only for salon subscriptions.</p>
            </div>
            <div className="card flat">
              <div className="icon-tile"><ShieldIcon /></div>
              <h3>Rules enforced on the server</h3>
              <p className="muted">Permissions, plan limits and booking conflicts are checked by the API, not just hidden in the app.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--warm" aria-labelledby="how-h">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">How it works</span>
            <h2 id="how-h">One booking, from discovery to the bill</h2>
          </div>
          <div className="grid grid-2" style={{ gap: 40 }}>
            <div>
              <h3 style={{ marginBottom: 20 }}>For customers</h3>
              <ol className="steps">
                <li><strong>Find a salon</strong><span className="muted">Search salons and see their services, staff and reviews.</span></li>
                <li><strong>Try Style Studio</strong><span className="muted">Take a photo, get a face-shape based hairstyle suggestion on your device, then book that style.</span></li>
                <li><strong>Book and show your QR</strong><span className="muted">Pick a stylist and time, confirm, and show the QR when you arrive. Pay the salon directly.</span></li>
              </ol>
            </div>
            <div>
              <h3 style={{ marginBottom: 20 }}>For salons</h3>
              <ol className="steps">
                {waitlist ? (
                  <li><strong>Join the waitlist</strong><span className="muted">Leave your details now. When Trim launches, create your owner account and salon. We review it, then you go live.</span></li>
                ) : (
                  <li><strong>Create your account</strong><span className="muted">Create your owner account and salon. We review it, then you go live.</span></li>
                )}
                <li><strong>Set up</strong><span className="muted">Choose services from a starter catalogue and set your own prices, durations and staff.</span></li>
                <li><strong>Run the day</strong><span className="muted">Scan to check in, take walk-ins, complete bookings and bill in a few taps.</span></li>
              </ol>
            </div>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="mock-h">
        <div className="container">
          <div className="section-head center">
            <span className="eyebrow">Inside Trim</span>
            <h2 id="mock-h">Built for the front desk and the phone in your pocket</h2>
            <p className="lede" style={{ marginInline: "auto" }}>Three surfaces share one account system and one set of rules.</p>
          </div>
          <div className="mock-grid">
            <figure className="mock-card" style={{ margin: 0 }}>
              <div style={{ display: "flex", justifyContent: "center" }}><CustomerQrPhone /></div>
              <figcaption><h3>Customer app</h3><p>Book, show a QR at the salon and leave a review after the visit. Free for customers.</p></figcaption>
            </figure>
            <figure className="mock-card" style={{ margin: 0 }}>
              <div style={{ display: "flex", justifyContent: "center" }}><SalonScanPhone /></div>
              <figcaption><h3>Salon app</h3><p>Scan QR codes, manage the day&apos;s queue, take walk-ins and bill from the shop floor.</p></figcaption>
            </figure>
            <figure className="mock-card" style={{ margin: 0, gridColumn: "1 / -1" }}>
              <DesktopDashboard />
              <figcaption><h3>Desktop dashboard (Pro)</h3><p style={{ marginInline: "auto" }}>Analytics, bookings calendar, billing history, staff and roles on a big screen.</p></figcaption>
            </figure>
          </div>
          <p className="caption">All screens are illustrations of the layout. They contain no real customer data.</p>
        </div>
      </section>

      <section className="section section--warm" aria-labelledby="feat-h">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Features</span>
            <h2 id="feat-h">The essentials, done carefully</h2>
          </div>
          <div className="grid grid-3">
            {features.map(({ icon: Icon, title, text }) => (
              <div className="card" key={title}>
                <div className="icon-tile"><Icon /></div>
                <h3>{title}</h3>
                <p className="muted">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="cta-h">
        <div className="container">
          <div className="card" style={{ background: "var(--amber)", color: "var(--on-amber)", borderColor: "transparent", padding: "clamp(28px, 5vw, 56px)" }}>
            <h2 id="cta-h" style={{ color: "var(--on-amber)" }}>Ready to try Trim at your salon?</h2>
            {waitlist ? (
              <p style={{ maxWidth: "60ch", marginTop: 12 }}>
                Starter is ₹599 a month and Pro is ₹1,299 a month. {FOUNDING.pricesFromLaunch} {FOUNDING.trialsExplained} {FOUNDING.cardNote}{" "}
                <Link href="/waitlist#terms" style={{ color: "var(--on-amber)", textDecoration: "underline" }}>Trial terms</Link>
              </p>
            ) : (
              <p style={{ maxWidth: "56ch", marginTop: 12 }}>
                Register in a couple of minutes. Starter is ₹599 a month and Pro is ₹1,299 a month, and every new salon starts with a 14-day trial.
              </p>
            )}
            <div className="btn-row">
              <WaitlistCta className="btn" style={{ background: "var(--on-amber)", color: "#fff" }} noteStyle={{ color: "var(--on-amber)" }} />
              <Link href="/contact" className="btn" style={{ borderColor: "var(--on-amber)", color: "var(--on-amber)" }}>Talk to us first</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
