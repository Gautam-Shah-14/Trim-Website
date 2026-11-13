import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageHero } from "@/components/PageHero";
import { RegisterForm } from "@/components/RegisterForm";
import { isWaitlistMode } from "@/lib/launch";

export const metadata: Metadata = isWaitlistMode()
  ? { title: "Join the waitlist", alternates: { canonical: "/waitlist" }, robots: { index: false } }
  : {
    title: "Register your salon",
    description: "Create your Trim owner account and salon. Every new salon starts with a 14-day trial; accounts are reviewed before going live.",
    alternates: { canonical: "/register" },
  };

export default function RegisterPage() {
  // Pre-launch (NEXT_PUBLIC_WAITLIST_MODE=1) nobody registers: next.config.ts redirects /register to
  // /waitlist, and this is the in-app fallback for the same rule.
  if (isWaitlistMode()) redirect("/waitlist");
  return (
    <>
      <PageHero eyebrow="Get started" title="Register your salon">
        Create your owner account and tell us about your salon. We review new salons before they appear to customers.
      </PageHero>
      <section className="section">
        <div className="container">
          <div className="auth-wrap wide card">
            <Suspense fallback={<p>Loading form...</p>}>
              <RegisterForm />
            </Suspense>
          </div>
        </div>
      </section>
    </>
  );
}
