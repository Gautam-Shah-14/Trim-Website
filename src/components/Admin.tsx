"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, errorMessage } from "@/lib/api-client";
import { formatDate } from "@/lib/format";
import { DEFAULT_PLANS, formatINR } from "@/lib/pricing";
import type { AdminStats, ContactMessage, Lead, LeadStage, Plan, Salon } from "@/lib/types";
import { useSession } from "@/lib/use-session";
import { fieldErrors, leadSchema, planEditSchema, rupeesToPaise } from "@/lib/validators";
import { Field } from "./Field";

type TabId = "overview" | "salons" | "plans" | "inbox" | "leads";
const STAGES: LeadStage[] = ["new", "contacted", "trial", "subscribed", "lost"];

function useLoad<T>(path: string, enabled: boolean) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    try {
      setData(await api<T>(path));
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [path]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on mount
    if (enabled) void reload();
  }, [enabled, reload]);
  return { data, error, reload, setData };
}

const ErrorBox = ({ msg }: { msg: string | null }) => (msg ? <div className="alert alert--error" role="alert" style={{ marginBottom: 16 }}>{msg}</div> : null);

function Overview() {
  const { data, error } = useLoad<AdminStats>("admin/stats", true);
  if (error) return <ErrorBox msg={error} />;
  if (!data) return <div className="skeleton" style={{ height: 100 }} />;
  const tiles: [string, number][] = [
    ["Salons", data.salons.total], ["Awaiting approval", data.salons.pending], ["Approved", data.salons.approved],
    ["Suspended", data.salons.suspended], ["Users", data.users], ["New messages", data.contactNew], ["Leads", data.leads],
  ];
  return (
    <>
      <div className="grid grid-3">
        {tiles.map(([k, n]) => (
          <div className="card flat" key={k}><div className="muted small">{k}</div><div className="stat">{n}</div></div>
        ))}
      </div>
      <h3 style={{ margin: "28px 0 12px" }}>Subscriptions by state</h3>
      <div className="btn-row">
        {Object.entries(data.subscriptions).map(([k, n]) => <span key={k} className="chip">{k.replace("_", " ")}: {n}</span>)}
        {Object.keys(data.subscriptions).length === 0 && <span className="muted">No subscriptions yet.</span>}
      </div>
    </>
  );
}

function SalonQueue() {
  const [filter, setFilter] = useState<"pending" | "approved" | "suspended" | "all">("pending");
  const { data, error, reload } = useLoad<Salon[]>(`admin/salons${filter === "all" ? "" : `?status=${filter}`}`, true);
  const [err, setErr] = useState<string | null>(null);
  async function setStatus(id: string, status: Salon["status"]) {
    try {
      await api(`admin/salons/${id}`, { method: "PATCH", body: { status } });
      setErr(null);
      await reload();
    } catch (e) {
      setErr(errorMessage(e));
    }
  }
  return (
    <>
      <div className="field" style={{ maxWidth: 260, marginBottom: 16 }}>
        <label htmlFor="sf">Show</label>
        <select id="sf" className="input" value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)}>
          <option value="pending">Awaiting approval</option><option value="approved">Approved</option><option value="suspended">Suspended</option><option value="all">All</option>
        </select>
      </div>
      <ErrorBox msg={error ?? err} />
      {!data ? <div className="skeleton" style={{ height: 80 }} /> : data.length === 0 ? <p className="muted">Nothing here.</p> : (
        <div className="table-wrap">
          <table>
            <caption className="sr-only">Salons</caption>
            <thead><tr><th scope="col">Salon</th><th scope="col">Owner</th><th scope="col">City</th><th scope="col">Registered</th><th scope="col">Status</th><th scope="col">Actions</th></tr></thead>
            <tbody>
              {data.map((s) => (
                <tr key={s.id}>
                  <th scope="row">{s.name}</th>
                  <td>{s.ownerName ?? "-"}<br /><span className="small muted">{s.ownerEmail}</span></td>
                  <td>{s.city ?? "-"}</td>
                  <td>{formatDate(s.createdAt)}</td>
                  <td><span className={`chip ${s.status === "approved" ? "chip--success" : s.status === "pending" ? "chip--amber" : "chip--danger"}`}>{s.status}</span></td>
                  <td>
                    <div className="btn-row">
                      {s.status !== "approved" && <button type="button" className="btn btn-primary btn-sm" onClick={() => setStatus(s.id, "approved")}>Approve<span className="sr-only"> {s.name}</span></button>}
                      {s.status !== "suspended" && <button type="button" className="btn btn-secondary btn-sm" onClick={() => setStatus(s.id, "suspended")}>Suspend<span className="sr-only"> {s.name}</span></button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function PlanEditor() {
  const { data, error, reload } = useLoad<Plan[]>("plans", true);
  const [edits, setEdits] = useState<Record<string, { m: string; a: string }>>({});
  const [msg, setMsg] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const plans = data ?? DEFAULT_PLANS;
  async function save(e: FormEvent, p: Plan) {
    e.preventDefault();
    const ed = edits[p.code] ?? { m: String(p.priceMonthlyPaise / 100), a: String(p.priceAnnualPaise / 100) };
    const m = rupeesToPaise(ed.m);
    const a = rupeesToPaise(ed.a);
    const parsed = m === null || a === null ? null : planEditSchema.safeParse({ priceMonthlyPaise: m, priceAnnualPaise: a });
    if (!parsed || !parsed.success) {
      setMsg({ kind: "error", text: parsed && !parsed.success ? Object.values(fieldErrors(parsed.error)).join(". ") : "Enter valid rupee amounts (max ₹1,00,000 monthly)." });
      return;
    }
    try {
      await api(`admin/plans/${p.code}`, { method: "PATCH", body: parsed.data });
      setMsg({ kind: "success", text: `${p.name} prices updated.` });
      await reload();
    } catch (er) {
      setMsg({ kind: "error", text: errorMessage(er) });
    }
  }
  return (
    <>
      <ErrorBox msg={error} />
      {msg && <div className={`alert alert--${msg.kind}`} role={msg.kind === "error" ? "alert" : "status"} style={{ marginBottom: 16 }}>{msg.text}</div>}
      <p className="muted small">Prices apply to new subscriptions. Existing Razorpay subscriptions keep their plan until you recreate Razorpay plans (see the KT guide).</p>
      <div className="grid grid-2" style={{ marginTop: 16 }}>
        {plans.map((p) => (
          <form key={p.code} className="card form" onSubmit={(e) => save(e, p)} aria-label={`${p.name} pricing`}>
            <h3>{p.name}</h3>
            <p className="small muted">Currently {formatINR(p.priceMonthlyPaise)} / month and {formatINR(p.priceAnnualPaise)} / year.</p>
            <Field id={`m-${p.code}`} name="monthly" label="Monthly price (₹)" inputMode="decimal" value={edits[p.code]?.m ?? String(p.priceMonthlyPaise / 100)} onChange={(e) => setEdits((s) => ({ ...s, [p.code]: { m: e.target.value, a: s[p.code]?.a ?? String(p.priceAnnualPaise / 100) } }))} />
            <Field id={`a-${p.code}`} name="annual" label="Annual price (₹)" inputMode="decimal" value={edits[p.code]?.a ?? String(p.priceAnnualPaise / 100)} onChange={(e) => setEdits((s) => ({ ...s, [p.code]: { a: e.target.value, m: s[p.code]?.m ?? String(p.priceMonthlyPaise / 100) } }))} />
            <button className="btn btn-primary" type="submit">Save {p.name}</button>
          </form>
        ))}
      </div>
    </>
  );
}

function Inbox() {
  const { data, error, reload } = useLoad<ContactMessage[]>("admin/contact-messages", true);
  const [err, setErr] = useState<string | null>(null);
  async function toggle(m: ContactMessage) {
    try {
      await api(`admin/contact-messages/${m.id}`, { method: "PATCH", body: { status: m.status === "new" ? "handled" : "new" } });
      await reload();
    } catch (e) {
      setErr(errorMessage(e));
    }
  }
  return (
    <>
      <ErrorBox msg={error ?? err} />
      {!data ? <div className="skeleton" style={{ height: 80 }} /> : data.length === 0 ? <p className="muted">No messages.</p> : (
        <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: 14 }}>
          {data.map((m) => (
            <li key={m.id} className="card flat">
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                <strong>{m.name}</strong>
                <span className={`chip ${m.status === "new" ? "chip--amber" : "chip--success"}`}>{m.status}</span>
              </div>
              <p className="small muted">{m.email}{m.phone ? ` · ${m.phone}` : ""}{m.salonName ? ` · ${m.salonName}` : ""} · {formatDate(m.createdAt)}</p>
              <p style={{ whiteSpace: "pre-wrap", margin: "10px 0" }}>{m.message}</p>
              <div className="btn-row">
                <a className="btn btn-secondary btn-sm" href={`mailto:${m.email}?subject=Re: your message to Trim`}>Reply by email</a>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => toggle(m)}>{m.status === "new" ? "Mark handled" : "Mark new"}</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Leads() {
  const { data, error, reload } = useLoad<Lead[]>("sales/leads", true);
  const [v, setV] = useState({ salonName: "", ownerName: "", phone: "", email: "", city: "", source: "", notes: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [invite, setInvite] = useState<{ leadName: string; url: string; code: string } | null>(null);

  async function add(e: FormEvent) {
    e.preventDefault();
    const parsed = leadSchema.safeParse(v);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    try {
      await api("sales/leads", { method: "POST", body: parsed.data });
      setV({ salonName: "", ownerName: "", phone: "", email: "", city: "", source: "", notes: "" });
      setMsg({ kind: "success", text: "Lead added." });
      await reload();
    } catch (er) {
      setMsg({ kind: "error", text: errorMessage(er) });
    }
  }
  async function move(l: Lead, stage: LeadStage) {
    try {
      await api(`sales/leads/${l.id}`, { method: "PATCH", body: { stage } });
      await reload();
    } catch (er) {
      setMsg({ kind: "error", text: errorMessage(er) });
    }
  }
  async function makeInvite(l: Lead) {
    try {
      const r = await api<{ inviteCode: string; registerUrl: string }>(`sales/leads/${l.id}/invite`, { method: "POST", body: {} });
      const url = r.registerUrl.startsWith("http") ? r.registerUrl : `${window.location.origin}${r.registerUrl}`;
      setInvite({ leadName: l.salonName, url, code: r.inviteCode });
    } catch (er) {
      setMsg({ kind: "error", text: errorMessage(er) });
    }
  }
  const bind = (k: keyof typeof v) => ({ value: v[k], error: errors[k], onChange: (e: { target: { value: string } }) => setV((s) => ({ ...s, [k]: e.target.value })) });

  return (
    <>
      <ErrorBox msg={error} />
      {msg && <div className={`alert alert--${msg.kind}`} role={msg.kind === "error" ? "alert" : "status"} style={{ marginBottom: 16 }}>{msg.text}</div>}
      {invite && (
        <div className="callout success" style={{ marginBottom: 20 }} role="status">
          <div style={{ minWidth: 0 }}>
            <strong>Invite for {invite.leadName}</strong> (code {invite.code})
            <p className="small" style={{ margin: "6px 0 10px", wordBreak: "break-all" }}>{invite.url}</p>
            <div className="btn-row">
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigator.clipboard?.writeText(invite.url)}>Copy link</button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setInvite(null)}>Dismiss</button>
            </div>
            <p className="small muted" style={{ marginTop: 8 }}>Send only to people who have asked to hear from us or who you have a lawful basis to contact. See docs/LEGAL_TODO.md.</p>
          </div>
        </div>
      )}
      <details className="card flat" style={{ marginBottom: 24 }}>
        <summary style={{ cursor: "pointer", fontWeight: 700 }}>Add a lead</summary>
        <form className="form" onSubmit={add} noValidate style={{ marginTop: 16 }}>
          <div className="form-row">
            <Field id="l-salon" name="salonName" label="Salon name" required {...bind("salonName")} />
            <Field id="l-owner" name="ownerName" label="Owner name" required {...bind("ownerName")} />
          </div>
          <div className="form-row">
            <Field id="l-phone" name="phone" label="Phone" type="tel" {...bind("phone")} />
            <Field id="l-email" name="email" label="Email" type="email" {...bind("email")} />
          </div>
          <div className="form-row">
            <Field id="l-city" name="city" label="City" {...bind("city")} />
            <Field id="l-source" name="source" label="Source" {...bind("source")} />
          </div>
          <Field id="l-notes" name="notes" label="Notes" as="textarea" rows={3} {...bind("notes")} />
          <button type="submit" className="btn btn-primary">Add lead</button>
        </form>
      </details>

      {!data ? <div className="skeleton" style={{ height: 80 }} /> : (
        <div className="pipeline">
          {STAGES.map((stage) => {
            const items = data.filter((l) => l.stage === stage);
            return (
              <section key={stage} className="pipeline-col" aria-labelledby={`st-${stage}`}>
                <h3 id={`st-${stage}`} style={{ textTransform: "capitalize" }}><span>{stage}</span><span className="chip">{items.length}</span></h3>
                {items.map((l) => (
                  <article key={l.id} className="lead-card">
                    <strong>{l.salonName}</strong>
                    <div className="small muted">{l.ownerName}{l.city ? ` · ${l.city}` : ""}</div>
                    {l.notes && <div className="small" style={{ marginTop: 4 }}>{l.notes}</div>}
                    <div className="field" style={{ marginTop: 8 }}>
                      <label className="sr-only" htmlFor={`mv-${l.id}`}>Stage for {l.salonName}</label>
                      <select id={`mv-${l.id}`} className="input" style={{ minHeight: 40, padding: "6px 10px" }} value={l.stage} onChange={(e) => move(l, e.target.value as LeadStage)}>
                        {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                    <button type="button" className="btn btn-secondary btn-sm" style={{ marginTop: 8 }} onClick={() => makeInvite(l)}>Create invite<span className="sr-only"> for {l.salonName}</span></button>
                  </article>
                ))}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}

export function Admin() {
  const router = useRouter();
  const { state, logout } = useSession();
  const [tab, setTab] = useState<TabId>("overview");

  const role = state.status === "ready" ? state.session.user.platformRole : null;
  const allowed = role === "admin" || role === "sales_agent";

  useEffect(() => {
    if (state.status === "anonymous") router.replace("/login?next=/admin");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sales agents only see Leads
    if (role === "sales_agent") setTab("leads");
  }, [state.status, role, router]);

  if (state.status !== "ready") return <div className="container section" aria-busy="true"><div className="skeleton" style={{ height: 120 }} /></div>;
  if (!allowed) {
    return (
      <div className="container section">
        <div className="alert alert--error" role="alert">This area is for Trim staff. <Link href="/portal">Go to your owner portal</Link>.</div>
      </div>
    );
  }

  const tabs: { id: TabId; label: string; admin: boolean }[] = [
    { id: "overview", label: "Overview", admin: true }, { id: "salons", label: "Salon approvals", admin: true },
    { id: "plans", label: "Plans and pricing", admin: true }, { id: "inbox", label: "Contact inbox", admin: true }, { id: "leads", label: "Leads pipeline", admin: false },
  ];
  const visible = tabs.filter((t) => role === "admin" || !t.admin);

  return (
    <div className="container section">
      <div className="dash-head">
        <div>
          <span className="eyebrow">{role === "admin" ? "Admin console" : "Sales console"}</span>
          <h1 style={{ fontSize: "clamp(1.8rem, 4vw, 2.4rem)" }}>Trim operations</h1>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={logout}>Sign out</button>
      </div>
      <div role="tablist" aria-label="Admin sections" className="tabs">
        {visible.map((t) => (
          <button
            key={t.id} role="tab" id={`tab-${t.id}`} aria-selected={tab === t.id} aria-controls={`panel-${t.id}`} tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setTab(t.id)}
            onKeyDown={(e) => {
              const i = visible.findIndex((x) => x.id === tab);
              if (e.key === "ArrowRight") { const n = visible[(i + 1) % visible.length]; if (n) { setTab(n.id); document.getElementById(`tab-${n.id}`)?.focus(); } }
              if (e.key === "ArrowLeft") { const n = visible[(i - 1 + visible.length) % visible.length]; if (n) { setTab(n.id); document.getElementById(`tab-${n.id}`)?.focus(); } }
            }}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === "overview" && role === "admin" && <Overview />}
        {tab === "salons" && role === "admin" && <SalonQueue />}
        {tab === "plans" && role === "admin" && <PlanEditor />}
        {tab === "inbox" && role === "admin" && <Inbox />}
        {tab === "leads" && <Leads />}
      </div>
    </div>
  );
}
