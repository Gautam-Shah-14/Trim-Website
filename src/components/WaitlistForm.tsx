"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ApiError, api } from "@/lib/api-client";
import { FOUNDING } from "@/content/founding-terms";
import { isWaitlistMode } from "@/lib/launch";
import { fieldErrors, waitlistSchema } from "@/lib/validators";
import { Field } from "./Field";

type Values = { salonName: string; ownerName: string; email: string; phone: string; consent: boolean; website: string };
const EMPTY: Values = { salonName: "", ownerName: "", email: "", phone: "", consent: false, website: "" };
const FIELDS = new Set(["salonName", "ownerName", "email", "phone", "consent"]);

type Problem = { kind: "closed" } | { kind: "message"; text: string };

/** Maps a failed submit to what the visitor sees. Exported for tests. */
export function waitlistProblem(e: unknown): Problem {
  if (e instanceof ApiError) {
    const reason = e.reason ?? (typeof e.info?.reason === "string" ? e.info.reason : null);
    if (e.status === 409 && reason === "WAITLIST_CLOSED") return { kind: "closed" };
    if (e.status === 422) return { kind: "message", text: "Please check the highlighted fields." };
    if (e.status === 429) {
      const s = e.retryAfterSec;
      return {
        kind: "message",
        text: s
          ? `Too many attempts right now. Please try again in ${s} second${s === 1 ? "" : "s"}.`
          : "Too many attempts right now. Please try again in a little while.",
      };
    }
    if (e.status === 0) return { kind: "message", text: "We couldn't reach Trim. Check your connection and try again." };
    if (e.status >= 500) return { kind: "message", text: "Something went wrong on our side. Please try again in a moment." };
    if (e.status === 409) return { kind: "message", text: e.message || "We couldn't add you to the list. Please try again." };
  }
  return { kind: "message", text: "Something went wrong. Please try again." };
}

function ClosedNotice() {
  // At launch the flag flips to 0 and /register works again; before that, don't show a register link.
  if (isWaitlistMode()) return <>{FOUNDING.closed}</>;
  return (
    <>
      The founding-salon waitlist has closed. Trim is live, <Link href="/register">register your salon</Link> instead.
    </>
  );
}

export function WaitlistForm() {
  const [v, setV] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState<Problem | null>(null);
  const [closed, setClosed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [waitUntil, setWaitUntil] = useState(0);
  const [joinedEmail, setJoinedEmail] = useState<string | null>(null);
  const successRef = useRef<HTMLHeadingElement>(null);

  // If the API already reports the list as closed, say so up front instead of after a submit.
  useEffect(() => {
    let cancelled = false;
    api<{ open?: boolean }>("waitlist", { prefix: "/api", maxRetries: 0 })
      .then((s) => {
        if (!cancelled && s?.open === false) setClosed(true);
      })
      .catch(() => { /* status is advisory; the POST is the authority */ });
    return () => {
      cancelled = true;
    };
  }, []);

  // Re-enable the button once Retry-After has passed.
  useEffect(() => {
    if (!waitUntil) return;
    const t = setTimeout(() => setWaitUntil(0), Math.max(0, waitUntil - Date.now()));
    return () => clearTimeout(t);
  }, [waitUntil]);

  useEffect(() => {
    if (joinedEmail) successRef.current?.focus();
  }, [joinedEmail]);

  const bind = (k: "salonName" | "ownerName" | "email" | "phone") => ({
    value: v[k],
    error: errors[k],
    onChange: (e: { target: { value: string } }) => setV((p) => ({ ...p, [k]: e.target.value })),
  });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setProblem(null);
    const parsed = waitlistSchema.safeParse({ ...v, source: "website" });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await api("waitlist", { method: "POST", body: parsed.data, prefix: "/api" });
      setJoinedEmail(parsed.data.email);
    } catch (err) {
      if (err instanceof ApiError && err.details.length) {
        const fe: Record<string, string> = {};
        for (const d of err.details) {
          const key = d.field.split(".").pop() ?? d.field;
          if (FIELDS.has(key) && !(key in fe)) fe[key] = d.issue;
        }
        setErrors(fe);
      }
      const p = waitlistProblem(err);
      if (p.kind === "closed") setClosed(true);
      else setProblem(p);
      if (err instanceof ApiError && err.status === 429) setWaitUntil(Date.now() + (err.retryAfterSec ?? 30) * 1000);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="waitlist-form">
      <div aria-live="polite" role="status">
        {joinedEmail && (
          <div className="alert alert--success waitlist-success">
            <h2 ref={successRef} tabIndex={-1}>You’re on the list.</h2>
            <p>{FOUNDING.success.replace(/^You’re on the list\. /, "")}</p>
            <p>A confirmation email is on its way to <strong>{joinedEmail}</strong>.</p>
          </div>
        )}
      </div>

      {!joinedEmail && (
        <form className="form" onSubmit={onSubmit} noValidate aria-describedby="waitlist-free">
          {closed && <div className="alert alert--info" role="alert"><ClosedNotice /></div>}
          {problem?.kind === "message" && <div className="alert alert--error" role="alert">{problem.text}</div>}
          {/* Honeypot: hidden from people and assistive tech; bots tend to fill it. */}
          <div className="hp" aria-hidden="true">
            <label htmlFor="wl-website">Leave this field empty</label>
            <input id="wl-website" name="website" tabIndex={-1} autoComplete="off" value={v.website} onChange={(e) => setV((p) => ({ ...p, website: e.target.value }))} />
          </div>
          <Field id="salonName" name="salonName" label="Salon name" autoComplete="organization" required maxLength={80} {...bind("salonName")} />
          <Field id="ownerName" name="ownerName" label="Owner name" autoComplete="name" required maxLength={80} {...bind("ownerName")} />
          <div className="form-row">
            <Field id="email" name="email" label="Email" type="email" autoComplete="email" required maxLength={254} {...bind("email")} />
            <Field id="phone" name="phone" label="Phone" type="tel" inputMode="tel" autoComplete="tel" hint="Optional. Indian mobile number." maxLength={16} {...bind("phone")} />
          </div>
          <div className="field">
            <label className="checkbox">
              <input
                type="checkbox" name="consent" checked={v.consent} onChange={(e) => setV((p) => ({ ...p, consent: e.target.checked }))}
                aria-required="true" aria-invalid={errors.consent ? true : undefined} aria-describedby={errors.consent ? "consent-err" : undefined}
              />
              <span>{FOUNDING.consent}</span>
            </label>
            {errors.consent && <span id="consent-err" className="error" role="alert">{errors.consent}</span>}
          </div>
          <button type="submit" className="btn btn-primary btn-block" disabled={busy || closed || waitUntil > 0}>
            {busy ? "Joining..." : "Join the waitlist"}
          </button>
          <p id="waitlist-free" className="small muted" style={{ margin: 0 }}>{FOUNDING.freeToJoin}</p>
        </form>
      )}
    </div>
  );
}
