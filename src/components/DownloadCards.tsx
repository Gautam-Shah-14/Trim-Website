"use client";

import { useEffect, useState } from "react";
import { parseDownloads, type DownloadItem, type DownloadsManifest } from "@/lib/downloads";
import { DownloadIcon } from "./Icons";

const DESCRIPTIONS: Record<keyof DownloadsManifest, string> = {
  customerApk: "For customers: find salons, try Style Studio and book. Android 7.0 or later.",
  salonApk: "For salon owners and staff: scan QR codes, manage bookings and bill. Android 7.0 or later.",
  desktop: "For Pro salons: analytics, calendar, billing and roles on Windows.",
};

function Card({ id, item, Title }: { id: keyof DownloadsManifest; item: DownloadItem; Title: "h2" | "h3" }) {
  return (
    <div className="card">
      <div className="icon-tile"><DownloadIcon /></div>
      <Title className="card-title">{item.label}</Title>
      <p className="muted">{DESCRIPTIONS[id]}</p>
      {item.url ? (
        <>
          <a className="btn btn-primary" href={item.url} rel="noopener" download>
            Download{item.version ? ` v${item.version}` : ""}
          </a>
          <p className="small muted" style={{ marginTop: 12, wordBreak: "break-all" }}>
            {item.sizeMb ? `${item.sizeMb} MB. ` : ""}
            {item.sha256 ? `SHA-256: ${item.sha256}` : ""}
          </p>
        </>
      ) : (
        <span className="chip" aria-label={`${item.label}: coming soon`}>Coming soon</span>
      )}
    </div>
  );
}

/** Reads /downloads.json at runtime so links can change without touching code. */
export function DownloadCards({ only, titleTag = "h2" }: { only?: (keyof DownloadsManifest)[]; titleTag?: "h2" | "h3" }) {
  const [data, setData] = useState<DownloadsManifest | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    fetch("/downloads.json", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("bad status"))))
      .then((j) => {
        const parsed = parseDownloads(j);
        if (cancelled) return;
        if (parsed) setData(parsed);
        else setFailed(true);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, []);

  if (failed) return <p className="alert alert--error" role="alert">Download links could not be loaded. Please try again later.</p>;
  if (!data) return <div className="grid grid-3" aria-busy="true"><div className="skeleton" style={{ height: 180 }} /><div className="skeleton" style={{ height: 180 }} /><div className="skeleton" style={{ height: 180 }} /></div>;
  const ids = (only ?? ["customerApk", "salonApk", "desktop"]) as (keyof DownloadsManifest)[];
  return (
    <div className="grid grid-3">
      {ids.map((id) => <Card key={id} id={id} item={data[id]} Title={titleTag} />)}
    </div>
  );
}
