"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { FOUNDING, FOUNDING_TERMS } from "@/content/founding-terms";
import { LEGAL_LINKS } from "@/lib/legal";

/**
 * Card note followed by the "Trial terms" disclosure (native <details>, keyboard and screen-reader
 * friendly). The disclosure carries id="terms", so /waitlist#terms (the link used in social posts)
 * opens it on load and scrolls to it; a same-page #terms link opens it via hashchange.
 */
export function TrialTerms() {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const openIfTargeted = () => {
      if (window.location.hash === "#terms" && ref.current) {
        ref.current.open = true;
        ref.current.scrollIntoView({ block: "start" });
      }
    };
    openIfTargeted();
    window.addEventListener("hashchange", openIfTargeted);
    return () => window.removeEventListener("hashchange", openIfTargeted);
  }, []);

  return (
    <>
      <p className="card-note">{FOUNDING.cardNote}</p>
      <details id="terms" ref={ref} className="terms">
        <summary>Trial terms</summary>
        <div className="terms-body">
          <ul>
            {FOUNDING_TERMS.map((t) => <li key={t}>{t}</li>)}
          </ul>
          <p>
            See also the <Link href="/legal/refund-cancellation">refund and cancellation notice</Link> and the{" "}
            <a href={LEGAL_LINKS.terms.url} rel="noopener">TokenBurners {LEGAL_LINKS.terms.label.toLowerCase()}</a>.
          </p>
        </div>
      </details>
    </>
  );
}
