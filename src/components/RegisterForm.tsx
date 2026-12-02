"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { ApiError, api, errorMessage } from "@/lib/api-client";
import { fieldErrors, registerOwnerSchema } from "@/lib/validators";
import { LEGAL_LINKS } from "@/lib/legal";
import { Field } from "./Field";

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

declare global {
  interface Window { turnstile?: { render(el: HTMLElement, opts: Record<string, unknown>): string; reset(id: string): void; remove(id: string): void } }
}

function useTurnstile() {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const tokenRef = useRef("");
  const [ready, setReady] = useState(!TURNSTILE_SITE_KEY);

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return;
    const existing = document.querySelector<HTMLScriptElement>('script[src*="challenges.cloudflare.com/turnstile"]');
    if (!existing) {
      const s = document.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      s.async = true;
      document.head.appendChild(s);
    }
    const interval = setInterval(() => {
      if (window.turnstile && containerRef.current && !widgetId.current) {
        widgetId.current = window.turnstile.render(containerRef.current, {
          sitekey: TURNSTILE_SITE_KEY,
          callback: (token: string) => { tokenRef.current = token; setReady(true); },
          "expired-callback": () => { tokenRef.current = ""; setReady(false); },
          "error-callback": () => { tokenRef.current = ""; setReady(false); },
        });
        clearInterval(interval);
      }
    }, 200);
    return () => clearInterval(interval);
  }, []);

  const reset = useCallback(() => {
    tokenRef.current = "";
    setReady(false);
    if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
  }, []);

  return { containerRef, getToken: () => tokenRef.current, ready, reset, enabled: !!TURNSTILE_SITE_KEY };
}

type Values = {
  fullName: string; phone: string; email: string; password: string; confirmPassword: string;
  salonName: string; city: string; state: string; pincode: string; addressLine: string; acceptTerms: boolean;
};

const EMPTY: Values = {
  fullName: "", phone: "", email: "", password: "", confirmPassword: "", salonName: "", city: "", state: "", pincode: "", addressLine: "", acceptTerms: false,
};

/** Maps server field names (e.g. "salon.name") onto our flat form keys. */
const SERVER_FIELD_MAP: Record<string, string> = {
  fullName: "fullName", phone: "phone", email: "email", password: "password",
  "salon.name": "salonName", "salon.city": "city", "salon.state": "state", "salon.pincode": "pincode", "salon.addressLine": "addressLine", inviteCode: "inviteCode",
};

export function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const invite = params.get("invite") ?? undefined;
  const [v, setV] = useState<Values>({
    ...EMPTY,
    salonName: params.get("salon")?.slice(0, 100) ?? "",
    fullName: params.get("owner")?.slice(0, 80) ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const turnstile = useTurnstile();

  const set = <K extends keyof Values>(k: K, val: Values[K]) => setV((p) => ({ ...p, [k]: val }));
  const bind = (k: Exclude<keyof Values, "acceptTerms">) => ({
    value: v[k],
    onChange: (e: { target: { value: string } }) => set(k, e.target.value),
    error: errors[k],
  });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const parsed = registerOwnerSchema.safeParse({
      fullName: v.fullName, phone: v.phone, email: v.email, password: v.password, confirmPassword: v.confirmPassword,
      salon: { name: v.salonName, city: v.city, state: v.state, pincode: v.pincode, addressLine: v.addressLine },
      acceptTerms: v.acceptTerms, inviteCode: invite,
    });
    if (!parsed.success) {
      const fe = fieldErrors(parsed.error);
      const flat: Record<string, string> = {};
      for (const [k, msg] of Object.entries(fe)) flat[SERVER_FIELD_MAP[k] ?? k] = msg;
      setErrors(flat);
      setFormError("Please fix the highlighted fields.");
      requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      // The BFF re-validates, calls POST /auth/register-owner, then signs the owner in.
      const turnstileToken = turnstile.getToken();
      const res = await api<{ signedIn: boolean }>("register", { method: "POST", body: { ...parsed.data, turnstileToken: turnstileToken || undefined }, prefix: "/api/auth" });
      router.push(res.signedIn ? "/portal?welcome=1" : "/login?registered=1");
    } catch (err) {
      if (err instanceof ApiError && err.details.length) {
        const flat: Record<string, string> = {};
        for (const d of err.details) flat[SERVER_FIELD_MAP[d.field] ?? d.field] = d.issue;
        setErrors(flat);
      }
      setFormError(errorMessage(err));
      setBusy(false);
      turnstile.reset();
    }
  }

  return (
    <form className="form" onSubmit={onSubmit} noValidate aria-describedby={formError ? "form-err" : undefined}>
      {formError && <div id="form-err" className="alert alert--error" role="alert">{formError}</div>}
      {invite && !errors.inviteCode && <div className="alert alert--info">You are registering with an invitation code.</div>}
      {errors.inviteCode && <div className="alert alert--error" role="alert">This invitation code is {errors.inviteCode}. Ask us for a new link, or register without one.</div>}

      <fieldset style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: 18 }}>
        <legend className="t-h3" style={{ padding: 0, marginBottom: 12, font: "700 1.15rem var(--font-heading)" }}>About you</legend>
        <Field id="fullName" name="fullName" label="Full name" autoComplete="name" required {...bind("fullName")} />
        <div className="form-row">
          <Field id="phone" name="phone" label="Mobile number" type="tel" inputMode="tel" autoComplete="tel" required hint="10-digit Indian number, or +country code." {...bind("phone")} />
          <Field id="email" name="email" label="Email" type="email" autoComplete="email" required {...bind("email")} />
        </div>
        <div className="form-row">
          <Field id="password" name="password" label="Password" type="password" autoComplete="new-password" required hint="At least 8 characters with a letter and a number." {...bind("password")} />
          <Field id="confirmPassword" name="confirmPassword" label="Confirm password" type="password" autoComplete="new-password" required {...bind("confirmPassword")} />
        </div>
      </fieldset>

      <fieldset style={{ border: 0, padding: 0, margin: "12px 0 0", display: "grid", gap: 18 }}>
        <legend style={{ padding: 0, marginBottom: 12, font: "700 1.15rem var(--font-heading)" }}>Your salon</legend>
        <Field id="salonName" name="salonName" label="Salon name" autoComplete="organization" required {...bind("salonName")} />
        <div className="form-row">
          <Field id="city" name="city" label="City" autoComplete="address-level2" required {...bind("city")} />
          <Field id="state" name="state" label="State" autoComplete="address-level1" {...bind("state")} />
        </div>
        <div className="form-row">
          <Field id="pincode" name="pincode" label="PIN code" inputMode="numeric" autoComplete="postal-code" maxLength={6} {...bind("pincode")} />
          <Field id="addressLine" name="addressLine" label="Street address" autoComplete="street-address" {...bind("addressLine")} />
        </div>
      </fieldset>

      <div className="field">
        <label className="checkbox">
          <input
            type="checkbox" name="acceptTerms" checked={v.acceptTerms} onChange={(e) => set("acceptTerms", e.target.checked)}
            aria-invalid={errors.acceptTerms ? true : undefined} aria-describedby={errors.acceptTerms ? "terms-err" : undefined}
          />
          <span>
            I agree to the <a href={LEGAL_LINKS.terms.url} target="_blank" rel="noopener noreferrer">{LEGAL_LINKS.terms.label}</a> and have read the{" "}
            <a href={LEGAL_LINKS.privacy.url} target="_blank" rel="noopener noreferrer">{LEGAL_LINKS.privacy.label}</a> (both on tokenburners.co.in, new tab) and the{" "}
            <Link href="/legal/refund-cancellation" target="_blank">refund and cancellation notice</Link>.
          </span>
        </label>
        {errors.acceptTerms && <span id="terms-err" className="error" role="alert">{errors.acceptTerms}</span>}
      </div>

      {turnstile.enabled && <div ref={turnstile.containerRef} style={{ marginTop: 8 }} />}

      <button type="submit" className="btn btn-primary btn-block" disabled={busy || !turnstile.ready}>
        {busy ? "Creating your account..." : "Create account and start trial"}
      </button>
      <p className="small muted">
        Already registered? <Link href="/login">Sign in</Link>. New salons are reviewed before they appear to customers.
      </p>
    </form>
  );
}
