import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/LoginForm";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to the Trim owner portal.",
  alternates: { canonical: "/login" },
  robots: { index: false, follow: true },
};

export default function LoginPage() {
  return (
    <section className="section">
      <div className="container">
        <div className="auth-wrap card">
          <h1 style={{ fontSize: "1.9rem", marginBottom: 8 }}>Sign in</h1>
          <p className="muted">Owner portal and admin console.</p>
          <Suspense fallback={<p>Loading form...</p>}>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </section>
  );
}
