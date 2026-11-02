import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHero } from "@/components/PageHero";
import { RegisterForm } from "@/components/RegisterForm";

export const metadata: Metadata = {
  title: "Register your salon",
  description: "Create your Trim owner account and salon. 14-day trial at Pro level; accounts are reviewed before going live.",
  alternates: { canonical: "/register" },
};

export default function RegisterPage() {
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
