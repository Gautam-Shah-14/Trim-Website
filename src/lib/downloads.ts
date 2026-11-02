export interface DownloadItem {
  label: string;
  url: string | null;
  version: string | null;
  sha256: string | null;
  sizeMb: number | null;
  updatedAt: string | null;
}
export type DownloadsManifest = Record<"salonApk" | "customerApk" | "desktop", DownloadItem>;

/** Only https links (or same-site paths) are ever rendered as download targets. */
export function safeDownloadUrl(url: unknown): string | null {
  if (typeof url !== "string") return null;
  if (url.startsWith("/") && !url.startsWith("//")) return url;
  try {
    return new URL(url).protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

export function parseDownloads(raw: unknown): DownloadsManifest | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, Partial<DownloadItem> | undefined>;
  const item = (k: string, fallback: string): DownloadItem => ({
    label: r[k]?.label ?? fallback,
    url: safeDownloadUrl(r[k]?.url),
    version: r[k]?.version ?? null,
    sha256: r[k]?.sha256 ?? null,
    sizeMb: typeof r[k]?.sizeMb === "number" ? (r[k]?.sizeMb as number) : null,
    updatedAt: r[k]?.updatedAt ?? null,
  });
  return {
    salonApk: item("salonApk", "Salon app (Android)"),
    customerApk: item("customerApk", "Customer app (Android)"),
    desktop: item("desktop", "Desktop app (Windows, Pro plan)"),
  };
}
