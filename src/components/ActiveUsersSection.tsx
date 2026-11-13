import { fillSeries, formatStickiness, type ActiveUsers } from "@/lib/active-users";

/** Admin overview: DAU/WAU/MAU with a customers/salon split and a 30-day DAU chart. Renders nothing when absent. */
export function ActiveUsersSection({ data }: { data?: ActiveUsers }) {
  if (!data) return null;
  const series = fillSeries(data.series, data.asOf);
  const peak = Math.max(0, ...series.map((s) => s.dau));
  const max = Math.max(1, peak);
  const W = 300;
  const H = 80;
  const bw = W / series.length;
  const tiles: [string, keyof Pick<ActiveUsers, "dau" | "wau" | "mau">][] = [
    ["Daily active users", "dau"],
    ["Weekly active users", "wau"],
    ["Monthly active users", "mau"],
  ];

  return (
    <section aria-labelledby="au-h" style={{ marginTop: 32 }}>
      <h3 id="au-h" style={{ marginBottom: 12 }}>Active users <span className="small muted">(as of {data.asOf})</span></h3>
      <div className="grid grid-3">
        {tiles.map(([label, k]) => (
          <div className="card flat" key={k}>
            <div className="muted small">{label}</div>
            <div className="stat">{data[k]}</div>
            <div className="small muted">Customers {data.byRole.customer[k]} · Salon {data.byRole.salon_user[k]}</div>
          </div>
        ))}
      </div>
      <p style={{ marginTop: 12 }}>
        Stickiness (DAU/MAU): <strong>{formatStickiness(data.dau, data.mau)}</strong>
      </p>
      <figure style={{ margin: "16px 0 0" }}>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="120" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          {series.map((s, i) => {
            const h = (s.dau / max) * (H - 2);
            return <rect key={s.day} x={i * bw + 1} y={H - h} width={bw - 2} height={h} rx="1" fill="var(--amber)" stroke="var(--line-strong)" strokeWidth="0.5" />;
          })}
          <line x1="0" y1={H - 0.5} x2={W} y2={H - 0.5} stroke="var(--line-strong)" strokeWidth="1" />
        </svg>
        <figcaption className="small muted">Daily active users, last 30 days ({series[0]?.day} to {data.asOf}). Peak {peak}.</figcaption>
      </figure>
      <table className="sr-only">
        <caption>Daily active users, last 30 days</caption>
        <thead><tr><th scope="col">Day</th><th scope="col">Daily active users</th></tr></thead>
        <tbody>
          {series.map((s) => <tr key={s.day}><th scope="row">{s.day}</th><td>{s.dau}</td></tr>)}
        </tbody>
      </table>
    </section>
  );
}
