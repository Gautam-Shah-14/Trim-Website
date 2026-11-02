"use client";

import { useState, type FormEvent } from "react";
import { ApiError, api, errorMessage } from "@/lib/api-client";
import { contactSchema, fieldErrors } from "@/lib/validators";
import { Field } from "./Field";

export function ContactForm() {
  const [v, setV] = useState({ name: "", email: "", phone: "", salonName: "", message: "", website: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const bind = (k: "name" | "email" | "phone" | "salonName" | "message") => ({
    value: v[k], error: errors[k], onChange: (e: { target: { value: string } }) => setV((p) => ({ ...p, [k]: e.target.value })),
  });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const parsed = contactSchema.safeParse(v);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await api("contact", { method: "POST", body: parsed.data });
      setSent(true);
    } catch (err) {
      if (err instanceof ApiError && err.details.length) setErrors(Object.fromEntries(err.details.map((d) => [d.field, d.issue])));
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="alert alert--success" role="status">
        <strong>Thank you, we have your message.</strong> We will reply to {v.email} as soon as we can.
      </div>
    );
  }

  return (
    <form className="form" onSubmit={onSubmit} noValidate>
      {formError && <div className="alert alert--error" role="alert">{formError}</div>}
      {/* Honeypot: hidden from people and assistive tech; bots tend to fill it. */}
      <div className="hp" aria-hidden="true">
        <label htmlFor="website">Leave this field empty</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" value={v.website} onChange={(e) => setV((p) => ({ ...p, website: e.target.value }))} />
      </div>
      <div className="form-row">
        <Field id="name" name="name" label="Your name" autoComplete="name" required {...bind("name")} />
        <Field id="email" name="email" label="Email" type="email" autoComplete="email" required {...bind("email")} />
      </div>
      <div className="form-row">
        <Field id="phone" name="phone" label="Mobile number" type="tel" autoComplete="tel" hint="Optional." {...bind("phone")} />
        <Field id="salonName" name="salonName" label="Salon name" autoComplete="organization" hint="Optional." {...bind("salonName")} />
      </div>
      <Field id="message" name="message" label="How can we help?" as="textarea" required {...bind("message")} />
      <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "Sending..." : "Send message"}</button>
    </form>
  );
}
