"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { api } from "@/lib/api-client";
import { FOUNDING } from "@/content/founding-terms";
import { isWaitlistMode } from "@/lib/launch";
import { WaitlistCta } from "./WaitlistCta";
import { DEFAULT_PLANS, buildComparison, planCardModel, sortActivePlans } from "@/lib/pricing";
import type { Interval, Plan } from "@/lib/types";
import { CheckIcon, InfoIcon, MinusIcon } from "./Icons";

function Cell({ v }: { v: string | boolean }) {
  if (typeof v === "string") return <>{v}</>;
  return v ? (
    <>
      <CheckIcon className="check" />
      <span className="sr-only">Included</span>
    </>
  ) : (
    <>
      <MinusIcon className="cross" />
      <span className="sr-only">Not included</span>
    </>
  );
}

const HIGHLIGHTS: Record<string, string[]> = {
  starter: ["Salon app: bookings, QR check-in, billing", "Four built-in staff roles", "Basic analytics"],
  pro: ["Everything in Starter", "Custom roles and permissions", "Windows desktop app", "Full analytics and CSV export", "Bill templates"],
};

export function PricingView({ initialInterval = "monthly" }: { initialInterval?: Interval }) {
  const [interval, setIntervalState] = useState<Interval>(initialInterval);
  const [plans, setPlans] = useState<Plan[]>(sortActivePlans(DEFAULT_PLANS));
  const [live, setLive] = useState<"loading" | "live" | "fallback">("loading");
  const labelId = useId();
  const waitlist = isWaitlistMode();

  useEffect(() => {
    let cancelled = false;
    api<Plan[]>("plans")
      .then((p) => {
        if (cancelled || !Array.isArray(p) || p.length === 0) return;
        setPlans(sortActivePlans(p));
        setLive("live");
      })
      .catch(() => !cancelled && setLive("fallback"));
    return () => {
      cancelled = true;
    };
  }, []);

  const rows = buildComparison(plans);

  return (
    <>
      <div className="center" style={{ marginBottom: 32 }}>
        <div role="radiogroup" aria-labelledby={labelId} className="toggle">
          <span id={labelId} className="sr-only">Billing period</span>
          {(["monthly", "annual"] as const).map((i) => (
            <button
              key={i} type="button" role="radio" aria-checked={interval === i}
              onClick={() => setIntervalState(i)}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight" || e.key === "ArrowLeft") setIntervalState(interval === "monthly" ? "annual" : "monthly");
              }}
            >
              {i === "monthly" ? "Monthly" : "Annual"}
            </button>
          ))}
        </div>
        <p className="small muted" style={{ marginTop: 10 }} aria-live="polite">
          {interval === "annual" ? "Annual billing is charged once a year." : "Monthly billing is charged every month. Switch to annual to pay less over the year."}        </p>
      </div>

      <div className="grid grid-2" style={{ maxWidth: 820, marginInline: "auto" }}>
        {plans.map((plan) => {
          const m = planCardModel(plan, interval);
          const featured = plan.code === "pro";
          return (
            <article key={plan.code} className={`card plan${featured ? " plan--featured" : ""}`} aria-labelledby={`plan-${plan.code}`}>
              {waitlist
                ? plan.code === "starter" && <span className="chip chip--amber" style={{ position: "absolute", top: -14, right: 20 }}>Founding salons: 2 months free</span>
                : featured && <span className="chip chip--amber" style={{ position: "absolute", top: -14, right: 20 }}>14-day trial included</span>}
              <h2 className="card-title" id={`plan-${plan.code}`}>{m.name}</h2>
              <p className="price" aria-live="polite">
                {m.priceLabel} <small>{m.perLabel}</small>
              </p>
              <p className="small muted" style={{ minHeight: "3em" }} aria-live="polite">{m.note}</p>
              <ul>
                {(HIGHLIGHTS[plan.code] ?? []).map((h) => (
                  <li key={h}><CheckIcon className="check" />{h}</li>
                ))}
              </ul>
              <WaitlistCta
                block
                className={`btn ${featured ? "btn-primary" : "btn-secondary"} btn-block`}
                launchHref={`/register?plan=${plan.code}&interval=${interval}`}
                launchLabel={`Start with ${m.name}`}
              />
            </article>
          );
        })}
      </div>

      <div className="callout" style={{ maxWidth: 820, marginInline: "auto", marginTop: 28 }}>
        <InfoIcon style={{ flex: "none", marginTop: 2 }} />
        <div>
          {waitlist ? (
            <>
              <strong>Founding-salon offer.</strong> {FOUNDING.pricesFromLaunch} {FOUNDING.trialsExplained} {FOUNDING.cardNote}{" "}
              <Link href="/waitlist#terms">Trial terms</Link>
            </>
          ) : (
            <>
              <strong>Free trial.</strong> Every new salon starts with a 14-day trial. Questions first? <Link href="/contact">Get in touch</Link>.
            </>
          )}
        </div>
      </div>

      <div className="table-wrap" style={{ marginTop: 48 }}>
        <table>
          <caption>Compare plans</caption>
          <thead>
            <tr>
              <th scope="col">Feature</th>
              {plans.map((p) => <th scope="col" key={p.code}>{p.name}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label}>
                <th scope="row">{r.label}</th>
                {r.values.map((v, i) => <td key={i}><Cell v={v} /></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="small muted" style={{ marginTop: 16 }}>
        Prices are in Indian rupees and are charged by Razorpay as a recurring subscription. You receive a receipt for each payment. Trim is not GST-registered at this time, so receipts are not tax invoices.
        {live === "fallback" && " (Showing standard prices; live prices could not be loaded.)"}
      </p>
    </>
  );
}
