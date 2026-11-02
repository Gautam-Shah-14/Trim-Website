import Link from "next/link";

export default function NotFound() {
  return (
    <section className="section">
      <div className="container center">
        <span className="eyebrow">404</span>
        <h1>That page is not here</h1>
        <p className="lede" style={{ marginInline: "auto", marginTop: 14 }}>The link may be old or mistyped.</p>
        <div className="btn-row" style={{ justifyContent: "center", marginTop: 24 }}>
          <Link href="/" className="btn btn-primary">Back to home</Link>
        </div>
      </div>
    </section>
  );
}
