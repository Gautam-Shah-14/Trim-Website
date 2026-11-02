/**
 * Illustrative product mockups built from HTML/CSS/SVG. They show layout and flow only:
 * no real salon names, ratings, prices or statistics appear in them.
 */
import type { CSSProperties, ReactNode } from "react";

const AMBER = "#FFB808";
const INK = "#1A1608";
const MUTED = "#5E5640";
const LINE = "#E7DEC4";
const WARM = "#FFF8E6";

function Phone({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className="phone" role="img" aria-label={label}>
      <span className="notch" />
      <div className="screen">{children}</div>
    </div>
  );
}

const bar = (w: string, h = 8, c = LINE, extra: CSSProperties = {}): CSSProperties => ({ width: w, height: h, background: c, borderRadius: 6, ...extra });

/** Deterministic QR-like pattern (illustrative; not a scannable code). */
function QrPattern({ size = 112 }: { size?: number }) {
  const n = 21;
  const cells: ReactNode[] = [];
  const finder = (x: number, y: number) => (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      let on: boolean;
      if (finder(x, y)) {
        const fx = x > 13 ? x - 14 : x;
        const fy = y > 13 ? y - 14 : y;
        on = fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4);
      } else {
        on = ((x * 7 + y * 13 + x * y * 3) % 5) < 2;
      }
      if (on) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />);
    }
  }
  return (
    <svg width={size} height={size} viewBox={`-1 -1 ${n + 2} ${n + 2}`} fill={INK} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="-1" y="-1" width={n + 2} height={n + 2} fill="#fff" />
      {cells}
    </svg>
  );
}

export function CustomerPhone() {
  return (
    <Phone label="Illustration of the Trim customer app: a face outline with a suggested hairstyle and a list of salons">
      <div style={{ padding: "26px 12px 10px", display: "grid", gap: 10, flex: 1 }}>
        <div style={bar("46%", 10, INK)} />
        <div style={{ background: WARM, borderRadius: 14, padding: 10, border: `1px solid ${LINE}` }}>
          <svg viewBox="0 0 120 112" width="100%" aria-hidden="true">
            <path d="M60 6c-22 0-36 16-36 40 0 30 14 52 36 52s36-22 36-52C96 22 82 6 60 6z" fill="#fff" stroke={INK} strokeWidth="2" />
            <path d="M24 44c-2-26 14-40 36-40s40 14 36 40c-8-14-20-20-36-20S32 30 24 44z" fill={AMBER} stroke={INK} strokeWidth="2" />
            <circle cx="46" cy="58" r="2.6" fill={INK} /><circle cx="74" cy="58" r="2.6" fill={INK} />
            <path d="M52 78c5 4 11 4 16 0" stroke={INK} strokeWidth="2" fill="none" strokeLinecap="round" />
            <g stroke={AMBER} strokeWidth="2" fill="none"><path d="M10 14v-6h6M110 14v-6h-6M10 98v6h6M110 98v6h-6" /></g>
          </svg>
          <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
            <span style={{ background: AMBER, color: INK, fontSize: 9, fontWeight: 700, padding: "3px 8px", borderRadius: 99 }}>Oval</span>
            <span style={{ background: "#fff", color: MUTED, fontSize: 9, padding: "3px 8px", borderRadius: 99, border: `1px solid ${LINE}` }}>Suggestion</span>
          </div>
        </div>
        {[0, 1].map((i) => (
          <div key={i} style={{ display: "flex", gap: 8, alignItems: "center", border: `1px solid ${LINE}`, borderRadius: 12, padding: 8 }}>
            <div style={{ width: 34, height: 34, borderRadius: 10, background: i ? "#FCE9B0" : AMBER, flex: "none" }} />
            <div style={{ display: "grid", gap: 5, flex: 1 }}><div style={bar("70%", 8, INK)} /><div style={bar("45%", 6)} /></div>
          </div>
        ))}
      </div>
      <div style={{ padding: 10 }}>
        <div style={{ background: AMBER, color: INK, borderRadius: 12, textAlign: "center", fontWeight: 800, fontSize: 11, padding: "10px 0" }}>Book this style</div>
      </div>
    </Phone>
  );
}

export function CustomerQrPhone() {
  return (
    <Phone label="Illustration of the booking QR screen in the Trim customer app">
      <div style={{ padding: "30px 14px 14px", display: "grid", gap: 12, justifyItems: "center", flex: 1, alignContent: "center", background: WARM }}>
        <div style={bar("40%", 10, INK)} />
        <div style={{ background: "#fff", padding: 12, borderRadius: 16, border: `2px solid ${AMBER}` }}><QrPattern size={118} /></div>
        <div style={bar("62%", 8)} />
        <div style={{ ...bar("48%", 8), opacity: 0.7 }} />
        <div style={{ border: `1.5px solid ${INK}`, borderRadius: 10, fontSize: 10, fontWeight: 700, padding: "7px 16px", color: INK }}>Show at the salon</div>
      </div>
    </Phone>
  );
}

export function SalonScanPhone() {
  return (
    <Phone label="Illustration of the Trim salon app scanning a customer's booking QR code">
      <div style={{ flex: 1, background: INK, position: "relative", display: "grid", placeItems: "center", paddingTop: 22 }}>
        <div style={{ position: "relative", width: 140, height: 140, display: "grid", placeItems: "center" }}>
          <div style={{ opacity: 0.9 }}><QrPattern size={104} /></div>
          {[
            { top: 0, left: 0, borderWidth: "4px 0 0 4px" }, { top: 0, right: 0, borderWidth: "4px 4px 0 0" },
            { bottom: 0, left: 0, borderWidth: "0 0 4px 4px" }, { bottom: 0, right: 0, borderWidth: "0 4px 4px 0" },
          ].map((s, i) => (
            <span key={i} style={{ position: "absolute", width: 28, height: 28, borderStyle: "solid", borderColor: AMBER, borderRadius: 6, ...s }} />
          ))}
          <span className="scan-line" style={{ position: "absolute", top: 10, left: 12, right: 12, height: 3, background: AMBER, borderRadius: 3, boxShadow: `0 0 12px ${AMBER}` }} />
        </div>
        <div style={{ position: "absolute", left: 10, right: 10, bottom: 10, background: "#fff", borderRadius: 14, padding: 10, display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ width: 22, height: 22, borderRadius: "50%", background: "#1F7A3E", display: "grid", placeItems: "center", flex: "none" }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
          </span>
          <div style={{ display: "grid", gap: 4, flex: 1 }}><div style={bar("60%", 8, INK)} /><div style={bar("40%", 6)} /></div>
        </div>
      </div>
    </Phone>
  );
}

export function DesktopDashboard() {
  const bars = [38, 56, 44, 70, 52, 84, 62];
  const navItems = 6;
  return (
    <div className="desktop-frame" role="img" aria-label="Illustration of the Trim desktop dashboard with a sidebar, summary tiles, a bar chart and a bookings list">
      <div style={{ background: "#fff", borderRadius: 8, overflow: "hidden", color: INK }}>
        <div style={{ background: "#F1E9CF", padding: "8px 12px", display: "flex", gap: 6, alignItems: "center" }}>
          {["#E5604F", "#F4B93C", "#58B368"].map((c) => <span key={c} style={{ width: 9, height: 9, borderRadius: "50%", background: c }} />)}
          <span style={{ marginLeft: 10, fontSize: 10, fontWeight: 700, color: MUTED }}>Trim Desktop</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "clamp(70px, 22%, 150px) 1fr", minHeight: 280 }}>
          <div style={{ background: WARM, padding: 12, display: "grid", gap: 10, alignContent: "start", borderRight: `1px solid ${LINE}` }}>
            {Array.from({ length: navItems }).map((_, i) => (
              <div key={i} style={{ display: "flex", gap: 8, alignItems: "center", padding: "6px 8px", borderRadius: 8, background: i === 0 ? AMBER : "transparent" }}>
                <span style={{ width: 10, height: 10, borderRadius: 3, background: i === 0 ? INK : LINE, flex: "none" }} />
                <span style={{ ...bar(i === 0 ? "70%" : "55%", 7, i === 0 ? INK : LINE) }} />
              </div>
            ))}
          </div>
          <div style={{ padding: 14, display: "grid", gap: 12, alignContent: "start" }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
              {["Bookings", "Completed", "Revenue"].map((k, i) => (
                <div key={k} style={{ border: `1px solid ${LINE}`, borderRadius: 10, padding: 8 }}>
                  <div style={{ fontSize: 9, color: MUTED, fontWeight: 600 }}>{k}</div>
                  <div style={{ ...bar("50%", 14, i === 2 ? AMBER : INK), marginTop: 6 }} />
                </div>
              ))}
            </div>
            <div style={{ border: `1px solid ${LINE}`, borderRadius: 10, padding: 10 }}>
              <div style={{ fontSize: 9, color: MUTED, fontWeight: 600, marginBottom: 6 }}>Daily bookings (sample layout)</div>
              <svg viewBox="0 0 140 60" width="100%" aria-hidden="true">
                {bars.map((h, i) => <rect key={i} x={6 + i * 19} y={56 - h * 0.62} width="12" height={h * 0.62} rx="3" fill={i === 5 ? AMBER : "#F3DFA0"} />)}
                <line x1="2" y1="56.5" x2="138" y2="56.5" stroke={LINE} />
              </svg>
            </div>
            {[0, 1, 2].map((i) => (
              <div key={i} style={{ display: "flex", gap: 8, alignItems: "center", borderBottom: `1px solid ${LINE}`, paddingBottom: 8 }}>
                <span style={{ width: 22, height: 22, borderRadius: "50%", background: i === 0 ? AMBER : LINE, flex: "none" }} />
                <span style={bar(`${50 - i * 8}%`, 7, INK)} />
                <span style={{ marginLeft: "auto", ...bar("14%", 7) }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
