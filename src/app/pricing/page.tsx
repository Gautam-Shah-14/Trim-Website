import type { Metadata } from "next";
import { PageHero } from "@/components/PageHero";
import { PricingView } from "@/components/PricingView";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Trim Starter is ₹599 a month (₹5,999 a year) and Pro is ₹1,299 a month (₹12,999 a year). Every new salon gets a 14-day trial at Pro level.",
  alternates: { canonical: "/pricing" },
};

export default function PricingPage() {
  return (
    <>
      <PageHero eyebrow="Pricing" title="Simple plans for salons of any size">
        Customers use Trim for free. Salons pay a flat subscription, with a 14-day trial at Pro level to start.
      </PageHero>
      <section className="section">
        <div className="container">
          <PricingView />
        </div>
      </section>
    </>
  );
}
