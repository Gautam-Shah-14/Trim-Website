import type { Metadata } from "next";
import { PageHero } from "@/components/PageHero";
import { PricingView } from "@/components/PricingView";
import { isWaitlistMode } from "@/lib/launch";

const waitlist = isWaitlistMode();

export const metadata: Metadata = {
  title: "Pricing",
  description: waitlist
    ? "Trim Starter is ₹599 a month (₹5,999 a year) and Pro is ₹1,299 a month (₹12,999 a year). Prices apply from launch. Founding salons on the waitlist get 2 months of Starter free."
    : "Trim Starter is ₹599 a month (₹5,999 a year) and Pro is ₹1,299 a month (₹12,999 a year). Every new salon gets a 14-day trial.",
  alternates: { canonical: "/pricing" },
};

export default function PricingPage() {
  return (
    <>
      <PageHero eyebrow="Pricing" title="Simple plans for salons of any size">
        {waitlist
          ? "Customers use Trim for free. Salons pay a flat subscription. Prices apply from launch."
          : "Customers use Trim for free. Salons pay a flat subscription, with a 14-day trial to start."}
      </PageHero>
      <section className="section">
        <div className="container">
          <PricingView />
        </div>
      </section>
    </>
  );
}
