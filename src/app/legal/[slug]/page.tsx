import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/PageHero";
import { POLICIES, POLICY_BY_SLUG } from "@/content/policies";
import { LEGAL_LIST } from "@/lib/legal";
import { SITE } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return POLICIES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = POLICY_BY_SLUG[slug];
  if (!p) return {};
  return { title: p.title, description: p.description, alternates: { canonical: `/legal/${p.slug}` } };
}

export default async function PolicyPage({ params }: Props) {
  const { slug } = await params;
  const policy = POLICY_BY_SLUG[slug];
  if (!policy) notFound();

  return (
    <>
      <PageHero eyebrow="Notices" title={policy.title}>
        {policy.description}
      </PageHero>
      <section className="section">
        <div className="container policy-layout">
          <nav className="policy-nav" aria-label="Notices">
            <ul>
              {POLICIES.map((p) => (
                <li key={p.slug}>
                  <Link href={`/legal/${p.slug}`} aria-current={p.slug === slug ? "page" : undefined}>{p.title}</Link>
                </li>
              ))}
              {LEGAL_LIST.map((l) => (
                <li key={l.url}>
                  <a href={l.url} rel="noopener">{l.label}<span className="sr-only"> (tokenburners.co.in)</span></a>
                </li>
              ))}
            </ul>
          </nav>
          <article className="prose">
            <p className="small muted">Last updated: {policy.updated}</p>
            <p>{policy.intro}</p>
            {policy.sections.map((s) => (
              <section key={s.h} aria-labelledby={`s-${s.h.replace(/\W+/g, "-")}`}>
                <h2 id={`s-${s.h.replace(/\W+/g, "-")}`}>{s.h}</h2>
                {s.p?.map((t, i) => <p key={i}>{t}</p>)}
                {s.ul && <ul>{s.ul.map((t, i) => <li key={i}>{t}</li>)}</ul>}
                {s.after?.map((t, i) => <p key={`a${i}`}>{t}</p>)}
              </section>
            ))}
            <hr />
            <p>
              The terms of use, privacy policy and cookies notice for Trim are the TokenBurners ones:{" "}
              {LEGAL_LIST.map((l, i) => (
                <span key={l.url}>
                  <a href={l.url} rel="noopener">{l.label}</a>
                  {i < LEGAL_LIST.length - 1 ? ", " : "."}
                </span>
              ))}
            </p>
            <p className="small muted">
              {SITE.byline}. Contact: <a href={`mailto:${SITE.email}`}>{SITE.email}</a>. {SITE.gstNote}
            </p>
          </article>
        </div>
      </section>
    </>
  );
}
