import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/PageHero";
import { WaitlistCta } from "@/components/WaitlistCta";
import { DesktopDashboard, SalonScanPhone } from "@/components/Mockups";
import { CalendarIcon, ChartIcon, QrIcon, ReceiptIcon, ScissorsIcon, UsersIcon } from "@/components/Icons";

export const metadata: Metadata = {
  title: "For salons",
  description: "Bookings, QR check-in, billing, staff roles and analytics for salons. Compare Trim Starter and Pro.",
  alternates: { canonical: "/for-salons" },
};

const blocks = [
  { icon: CalendarIcon, title: "Calendar that cannot double-book", text: "Every stylist has their own timeline. Slots are computed from working hours, time off, service durations and a per-stylist speed setting, and a held slot is protected for five minutes while the customer confirms." },
  { icon: QrIcon, title: "QR check-in at the door", text: "A scan atomically moves a booking to checked-in. Repeat scans, codes for another salon and codes outside the window (30 minutes before to 60 minutes after) are refused with a clear reason. A manual code fallback is there for bad lighting." },
  { icon: ScissorsIcon, title: "Your services, your prices", text: "Start from a gender-neutral catalogue (hair, beard, skin, nails, spa, bridal, combos) and then set your own price and duration for each service, and choose which staff do which." },
  { icon: ReceiptIcon, title: "Billing that matches the till", text: "Create a bill from a booking or from scratch, split payment across methods, and share a PDF. Numbers run in an unbroken sequence per salon. You choose which payment methods your salon accepts." },
  { icon: UsersIcon, title: "Roles that fit a real team", text: "Owner, manager, receptionist and stylist come built in. Pro adds custom roles and a permission matrix. The last owner can never be removed by accident." },
  { icon: ChartIcon, title: "Analytics", text: "Starter: bookings, completions, no-shows and revenue totals. Pro: per-service and per-staff breakdowns, a busy-hours heat map, repeat-customer rate, daily trends and CSV export." },
];

export default function ForSalonsPage() {
  return (
    <>
      <PageHero eyebrow="For salons" title="Run the day from your phone. Review the month on your desktop.">
        Trim replaces the paper diary and the scattered WhatsApp bookings with one system your whole team can use.
      </PageHero>

      <section className="section">
        <div className="container grid grid-2">
          {blocks.map(({ icon: Icon, title, text }) => (
            <div className="card" key={title}>
              <div className="icon-tile"><Icon /></div>
              <h2 style={{ fontSize: "1.25rem" }}>{title}</h2>
              <p className="muted" style={{ marginTop: 10 }}>{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section section--warm">
        <div className="container grid grid-2" style={{ alignItems: "center", gap: 48 }}>
          <div>
            <span className="eyebrow">Salon app</span>
            <h2>Scan, serve, bill</h2>
            <p className="lede" style={{ marginTop: 14 }}>
              The salon app is built around the front desk&apos;s day: today&apos;s queue, who is next, a scanner, walk-ins and a quick bill. If your plan lapses, your team can still view and check in existing bookings and export data; new bookings and bills pause until you renew.
            </p>
          </div>
          <div style={{ display: "flex", justifyContent: "center" }}><SalonScanPhone /></div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Pro</span>
            <h2>A desktop dashboard for owners and managers</h2>
            <p className="lede" style={{ marginTop: 14 }}>
              Pro adds a Windows app with analytics, a bookings calendar by staff, billing history, roles editor, branding and a USB scanner box for the front desk.
            </p>
          </div>
          <DesktopDashboard />
          <p className="caption">Illustrative layout, not real data.</p>
        </div>
      </section>

      <section className="section section--warm">
        <div className="container center">
          <h2>Starter or Pro?</h2>
          <p className="lede" style={{ marginInline: "auto", marginTop: 12 }}>
            Starter suits a single-branch salon with up to three staff. Pro is for growing teams, up to three branches, custom roles, full analytics and the desktop app.
          </p>
          <div className="btn-row" style={{ justifyContent: "center", marginTop: 24 }}>
            <Link href="/pricing" className="btn btn-primary">Compare plans</Link>
            <WaitlistCta className="btn btn-secondary" />
          </div>
        </div>
      </section>
    </>
  );
}
