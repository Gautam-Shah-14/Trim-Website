"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api, errorMessage } from "@/lib/api-client";
import { isWaitlistMode } from "@/lib/launch";
import { fieldErrors, loginSchema } from "@/lib/validators";
import type { SessionInfo } from "@/lib/types";
import { Field } from "./Field";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const parsed = loginSchema.safeParse({ identifier, password });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      const s = await api<SessionInfo>("login", { method: "POST", body: parsed.data, prefix: "/api/auth" });
      const role = s.user.role;
      const next = params.get("next");
      const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : null;
      router.push(safeNext ?? (role === "admin" || role === "sales_agent" ? "/admin" : "/portal"));
      router.refresh();
    } catch (err) {
      setFormError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={onSubmit} noValidate>
      {params.get("registered") && <div className="alert alert--success" role="status">Account created. Please sign in.</div>}
      {formError && <div className="alert alert--error" role="alert">{formError}</div>}
      <Field id="identifier" name="identifier" label="Email or mobile number" autoComplete="username" required value={identifier} onChange={(e) => setIdentifier(e.target.value)} error={errors.identifier} />
      <Field id="password" name="password" label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
      <button type="submit" className="btn btn-primary btn-block" disabled={busy}>{busy ? "Signing in..." : "Sign in"}</button>
      <p className="small muted">
        New to Trim? {isWaitlistMode() ? <Link href="/waitlist">Join the waitlist</Link> : <Link href="/register">Register your salon</Link>}. Forgot your password? <Link href="/contact">Contact us</Link>.
      </p>
    </form>
  );
}
