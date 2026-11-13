/** Active-user counts from GET /admin/stats (`activeUsers`, optional: older APIs omit it). */
export interface ActiveCounts {
  dau: number;
  wau: number;
  mau: number;
}
export interface ActiveUsers extends ActiveCounts {
  asOf: string;
  byRole: { customer: ActiveCounts; salon_user: ActiveCounts };
  series: { day: string; dau: number }[];
}

/** DAU/MAU as a percentage with one decimal, or an em dash when MAU is 0. */
export function formatStickiness(dau: number, mau: number): string {
  if (!mau) return "—";
  return `${((dau / mau) * 100).toFixed(1)}%`;
}

/** The `days` calendar days ending at `asOf` (YYYY-MM-DD), oldest first; days missing from `series` count 0. */
export function fillSeries(series: { day: string; dau: number }[], asOf: string, days = 30): { day: string; dau: number }[] {
  const byDay = new Map(series.map((s) => [s.day, s.dau]));
  const end = Date.parse(`${asOf}T00:00:00Z`);
  return Array.from({ length: days }, (_, i) => {
    const day = new Date(end - (days - 1 - i) * 86_400_000).toISOString().slice(0, 10);
    return { day, dau: byDay.get(day) ?? 0 };
  });
}
