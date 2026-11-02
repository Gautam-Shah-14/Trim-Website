import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/ContactForm";
import { PageHero } from "@/components/PageHero";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description: "Questions about Trim, plans or onboarding your salon? Send us a message.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <>
      <PageHero eyebrow="Contact" title="Talk to us">
        Questions about plans, onboarding or the apps? Send a message and we will get back to you.
      </PageHero>
      <section className="section">
        <div className="container grid grid-2" style={{ gap: 40, alignItems: "start" }}>
          <div className="card">
            <ContactForm />
          </div>
          <div>
            <h2 style={{ fontSize: "1.3rem" }}>Other ways to reach us</h2>
            <p style={{ marginTop: 12 }}>
              Email: <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
            </p>
            <p className="muted">
              Trim is operated by {SITE.operator}. For privacy requests, see the <Link href="/legal/privacy">Privacy Policy</Link>.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
