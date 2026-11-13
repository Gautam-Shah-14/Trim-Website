"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, errorMessage, newIdempotencyKey } from "@/lib/api-client";
import { daysUntil, formatDate, SUB_STATUS_LABEL } from "@/lib/format";
import { DEFAULT_PLANS, formatINR, planCardModel, sortActivePlans } from "@/lib/pricing";
import { isCheckoutConfirmed, openRazorpayCheckout, pollSubscription, type CheckoutTarget } from "@/lib/razorpay";
import type { CheckoutResult, Interval, Plan, Receipt, Salon, Subscription } from "@/lib/types";
import { useSession } from "@/lib/use-session";
import { LEGAL_LINKS } from "@/lib/legal";
import { isWaitlistMode } from "@/lib/launch";
import { DownloadCards } from "./DownloadCards";

const READ_ONLY = new Set(["halted", "cancelled", "expired"]);

function statusChip(s: string) {
  const cls = s === "active" ? "chip--success" : s === "trialing" ? "chip--info" : s === "past_due" ? "chip--amber" : "chip--danger";
  return <span className={`chip ${cls}`}>{SUB_STATUS_LABEL[s] ?? s}</span>;
}

export function Portal() {
  const router = useRouter();
  const { state, logout } = useSession();
  const [salon, setSalon] = useState<Salon | null>(null);
  const [sub, setSub] = useState<Subscription | null>(null);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [plans, setPlans] = useState<Plan[]>(sortActivePlans(DEFAULT_PLANS));
  const [loadError, setLoadError] = useState<string | null>(null);
  const [planCode, setPlanCode] = useState("pro");
  const [interval, setIntervalState] = useState<Interval>("monthly");
  const [busy, setBusy] = useState<"idle" | "starting" | "confirming">("idle");
  const [notice, setNotice] = useState<{ kind: "success" | "error" | "info"; text: string } | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const salonId = state.status === "ready" ? state.session.memberships[0]?.salonId : undefined;

  useEffect(() => {
    if (state.status === "anonymous") router.replace("/login?next=/portal");
  }, [state.status, router]);

  const reload = useCallback(async (id: string) => {
    try {
      const [s, su, r] = await Promise.all([
        api<Salon>(`salons/${id}`),
        api<Subscription>(`salons/${id}/subscription`),
        api<Receipt[]>(`salons/${id}/subscription/receipts`).catch(() => [] as Receipt[]),
      ]);
      setSalon(s);
      setSub(su);
      setReceipts(r);
      setPlanCode((c) => (su.planCode && c === "pro" ? su.planCode : c));
      setLoadError(null);
    } catch (e) {
      setLoadError(errorMessage(e));
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load keyed on the session
    if (salonId) void reload(salonId);
  }, [salonId, reload]);

  useEffect(() => {
    api<Plan[]>("plans").then((p) => Array.isArray(p) && p.length && setPlans(sortActivePlans(p))).catch(() => undefined);
    return () => abortRef.current?.abort();
  }, []);

  async function startCheckout() {
    if (!salonId || state.status !== "ready") return;
    const target: CheckoutTarget = { planCode, interval };
    const plan = plans.find((p) => p.code === planCode);
    setNotice(null);
    setBusy("starting");
    try {
      const co = await api<CheckoutResult>(`salons/${salonId}/subscription/checkout`, {
        method: "POST", body: target, idempotencyKey: newIdempotencyKey(),
      });
      const { user } = state.session;
      const confirm = async () => {
        setBusy("confirming");
        setNotice({ kind: "info", text: "Payment submitted. We are waiting for confirmation from Razorpay. This usually takes a few seconds." });
        abortRef.current = new AbortController();
        const wasTrialing = sub?.status === "trialing";
        const final = await pollSubscription(() => api<Subscription>(`salons/${salonId}/subscription`), (s) => isCheckoutConfirmed(s, target), { signal: abortRef.current.signal });
        await reload(salonId);
        setBusy("idle");
        setNotice(
          final
            ? { kind: "success", text: "Payment confirmed. Your subscription is active. A receipt will appear below." }
            : wasTrialing
              ? { kind: "info", text: "Your payment method was submitted. While your trial runs the first charge happens when the trial ends, so the status stays on trial until then. If it does not update after that, contact us." }
              : { kind: "info", text: "We have not received confirmation yet. If money was deducted, it will show up here shortly; refresh in a minute or contact us." },
        );
      };

      if (co.keyId.startsWith("rzp_test_mock")) {
        // Mock mode only: skip loading Razorpay and let the fake backend "confirm" after a couple of polls.
        await confirm();
        return;
      }
      await openRazorpayCheckout({
        keyId: co.keyId, subscriptionId: co.razorpaySubscriptionId, salonName: salon?.name ?? "your salon", planName: plan?.name ?? planCode,
        prefill: { name: user.fullName, email: user.email ?? undefined, contact: user.phone ?? undefined },
        // The client callback is NOT proof of payment: it only starts polling the server.
        onSubmitted: () => void confirm(),
        onDismiss: () => setBusy((b) => (b === "starting" ? "idle" : b)),
      });
    } catch (e) {
      setBusy("idle");
      setNotice({ kind: "error", text: errorMessage(e) });
    }
  }

  async function cancelAtPeriodEnd() {
    if (!salonId || !window.confirm("Cancel at the end of the current period? You keep access until then.")) return;
    try {
      const view = await api<Subscription>(`salons/${salonId}/subscription/cancel`, { method: "POST", body: {} });
      setSub(view);
      await reload(salonId);
      setNotice({ kind: "success", text: "Your subscription will end at the close of the current period." });
    } catch (e) {
      setNotice({ kind: "error", text: errorMessage(e) });
    }
  }

  if (state.status === "loading" || state.status === "anonymous") {
    return <div className="container section" aria-busy="true"><div className="skeleton" style={{ height: 120 }} /></div>;
  }

  const { user, memberships } = state.session;
  const trialDays = daysUntil(sub?.trialEndsAt);

  return (
    <div className="container section">
      <div className="dash-head">
        <div>
          <span className="eyebrow">Owner portal</span>
          <h1 style={{ fontSize: "clamp(1.8rem, 4vw, 2.4rem)" }}>Hello, {user.fullName.split(" ")[0]}</h1>
        </div>
        <div className="btn-row">
          {(user.role === "admin" || user.role === "sales_agent") && <Link href="/admin" className="btn btn-secondary btn-sm">Admin console</Link>}
          <button type="button" className="btn btn-secondary btn-sm" onClick={logout}>Sign out</button>
        </div>
      </div>

      {notice && <div className={`alert alert--${notice.kind}`} role={notice.kind === "error" ? "alert" : "status"} style={{ marginBottom: 20 }}>{notice.text}</div>}
      {loadError && <div className="alert alert--error" role="alert" style={{ marginBottom: 20 }}>{loadError}</div>}

      {memberships.length === 0 ? (
        <div className="card"><p>No salon is linked to this account yet. {isWaitlistMode() ? <Link href="/waitlist">Join the waitlist</Link> : <Link href="/register">Register a salon</Link>} or <Link href="/contact">contact us</Link>.</p></div>
      ) : (
        <div className="grid grid-2" style={{ alignItems: "start" }}>
          <section className="card" aria-labelledby="salon-h">
            <h2 id="salon-h" style={{ fontSize: "1.3rem", marginBottom: 14 }}>Your salon</h2>
            {!salon ? <div className="skeleton" /> : (
              <>
                <dl className="kv">
                  <dt>Name</dt><dd>{salon.name}</dd>
                  <dt>City</dt><dd>{salon.city ?? "-"}</dd>
                  <dt>Status</dt>
                  <dd>
                    {salon.status === "approved" && <span className="chip chip--success">Approved</span>}
                    {salon.status === "pending" && <span className="chip chip--amber">Pending approval</span>}
                    {salon.status === "suspended" && <span className="chip chip--danger">Suspended</span>}
                  </dd>
                </dl>
                {salon.status === "pending" && (
                  <p className="small muted" style={{ marginTop: 14 }}>We review every new salon. Once approved, it becomes visible to customers. You can use your trial in the salon app meanwhile. Questions? <Link href="/contact">Contact us</Link>.</p>
                )}
                {salon.status === "suspended" && <p className="small" style={{ marginTop: 14 }}>This salon is suspended. Please <Link href="/contact">contact us</Link>.</p>}
              </>
            )}
          </section>

          <section className="card" aria-labelledby="sub-h">
            <h2 id="sub-h" style={{ fontSize: "1.3rem", marginBottom: 14 }}>Subscription</h2>
            {!sub ? <div className="skeleton" /> : (
              <>
                <dl className="kv">
                  <dt>Plan</dt><dd style={{ textTransform: "capitalize" }}>{sub.planCode} ({sub.interval})</dd>
                  <dt>Status</dt><dd>{statusChip(sub.status)}</dd>
                  {sub.status === "trialing" && <><dt>Trial ends</dt><dd>{formatDate(sub.trialEndsAt)}{trialDays !== null && trialDays >= 0 ? ` (${trialDays} days left)` : ""}</dd></>}
                  {sub.currentPeriodEnd && <><dt>{sub.cancelAtPeriodEnd ? "Ends on" : "Renews on"}</dt><dd>{formatDate(sub.currentPeriodEnd)}</dd></>}
                  {sub.compUntil && <><dt>Complimentary until</dt><dd>{formatDate(sub.compUntil)}</dd></>}
                </dl>
                {READ_ONLY.has(sub.status) && (
                  <div className="callout danger" style={{ marginTop: 16 }}>
                    Your salon is read-only: no new bookings or bills. Existing bookings are honoured, and you can still view and export data. Subscribe below to restore full access.
                  </div>
                )}
                {sub.status === "past_due" && <div className="callout" style={{ marginTop: 16 }}>Your last payment did not go through. You have a 7-day grace period with full access; please update payment in Razorpay or subscribe again.</div>}

                <hr />
                {sub.status === "active" && !sub.cancelAtPeriodEnd ? (
                  <div className="callout info">
                    <div>You are subscribed. To switch plan, cancel at the end of the period below, then choose a new plan here once the period ends. See the <Link href="/legal/refund-cancellation">refund and cancellation notice</Link>.</div>
                  </div>
                ) : (
                <>
                <h3 style={{ fontSize: "1.05rem", marginBottom: 12 }}>{sub.status === "active" ? "Choose a new plan" : "Start or upgrade your plan"}</h3>
                <div className="form">
                  <div className="form-row">
                    <div className="field">
                      <label htmlFor="plan">Plan</label>
                      <select id="plan" className="input" value={planCode} onChange={(e) => setPlanCode(e.target.value)}>
                        {plans.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="interval">Billing</label>
                      <select id="interval" className="input" value={interval} onChange={(e) => setIntervalState(e.target.value as Interval)}>
                        <option value="monthly">Monthly</option>
                        <option value="annual">Annual</option>
                      </select>
                    </div>
                  </div>
                  {(() => {
                    const p = plans.find((x) => x.code === planCode);
                    if (!p) return null;
                    const m = planCardModel(p, interval);
                    return <p className="small muted" aria-live="polite">{m.priceLabel} {m.perLabel}. {m.note}</p>;
                  })()}
                  <button type="button" className="btn btn-primary" onClick={startCheckout} disabled={busy !== "idle" || salon?.status === "suspended"}>
                    {busy === "starting" ? "Opening checkout..." : busy === "confirming" ? "Confirming payment..." : "Subscribe with Razorpay"}
                  </button>
                  <p className="small muted">
                    By subscribing you agree to the <a href={LEGAL_LINKS.terms.url} target="_blank" rel="noopener noreferrer">{LEGAL_LINKS.terms.label}</a> and the{" "}
                    <Link href="/legal/refund-cancellation" target="_blank">refund and cancellation notice</Link>. Payments are processed by Razorpay; your subscription is confirmed only after Razorpay notifies our server.
                  </p>
                </div>
                </>
                )}
                {sub.status === "active" && !sub.cancelAtPeriodEnd && (
                  <button type="button" className="btn btn-ghost btn-sm" style={{ marginTop: 12 }} onClick={cancelAtPeriodEnd}>Cancel at end of period</button>
                )}
              </>
            )}
          </section>
        </div>
      )}

      <section style={{ marginTop: 40 }} aria-labelledby="rec-h">
        <h2 id="rec-h" style={{ fontSize: "1.4rem", marginBottom: 16 }}>Receipts</h2>
        {receipts.length === 0 ? (
          <p className="muted">No receipts yet. A receipt is issued for each subscription payment. These are payment receipts, not tax invoices.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <caption className="sr-only">Subscription receipts</caption>
              <thead><tr><th scope="col">Receipt no.</th><th scope="col">Issued</th><th scope="col">Period</th><th scope="col" className="num">Amount</th></tr></thead>
              <tbody>
                {receipts.map((r) => (
                  <tr key={r.id}>
                    <th scope="row">{r.receiptNo}</th>
                    <td>{formatDate(r.issuedAt)}</td>
                    <td>{formatDate(r.periodStart)} to {formatDate(r.periodEnd)}</td>
                    <td className="num">{formatINR(r.amountPaise)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="small muted" style={{ marginTop: 10 }}>Trim is not GST-registered at this time.</p>
      </section>

      <section style={{ marginTop: 40 }} aria-labelledby="dl-h">
        <h2 id="dl-h" style={{ fontSize: "1.4rem", marginBottom: 16 }}>Downloads</h2>
        <DownloadCards titleTag="h3" />
      </section>
    </div>
  );
}
