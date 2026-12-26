import type { Point } from "./series";

export const DAY = 86_400_000;
export const time = (date: string) => Date.parse(`${date}T00:00:00Z`);

export type Reading = { date: string; value: number | null };

export const latest = (points: Point[]) => points[points.length - 1];

// The reading a year before `date`. Monthly and quarterly data share the same day of the
// month. Weekly data doesn't, so take the closest reading within four days. If that month
// was never published, return nothing: don't quietly compare with a different month.
export function yearBefore(points: Point[], date: string): Point | undefined {
  const target = `${Number(date.slice(0, 4)) - 1}${date.slice(4)}`;
  const exact = points.find((p) => p.date === target);
  if (exact) return exact;
  return points
    .map((p) => ({ p, gap: Math.abs(time(p.date) - time(target)) }))
    .filter(({ gap }) => gap <= 4 * DAY)
    .sort((a, b) => a.gap - b.gap)[0]?.p;
}

export const pct = (now: number, then: number) => (now / then - 1) * 100;

export function yearlyChange(points: Point[], date = latest(points).date): number | undefined {
  const now = points.find((p) => p.date === date);
  const then = now && yearBefore(points, date);
  return now && then ? pct(now.value, then.value) : undefined;
}

// The latest month both series have a yearly change for, so pay and prices are always
// compared over the same twelve months.
export function sharedYear(a: Point[], b: Point[]) {
  for (let i = a.length - 1; i >= 0; i--) {
    const { date } = a[i];
    const x = yearlyChange(a, date);
    const y = yearlyChange(b, date);
    if (x !== undefined && y !== undefined) return { date, a: x, b: y, real: ((1 + x / 100) / (1 + y / 100) - 1) * 100 };
  }
  throw new Error("The two series never overlap");
}

export const isRecord = (points: Point[]) => latest(points).value >= Math.max(...points.map((p) => p.value));

export function recent<T extends { date: string }>(points: T[], years: number): T[] {
  const start = time(points[points.length - 1].date) - years * 366 * DAY;
  return points.filter((p) => time(p.date) >= start);
}

// The month before `date`, for a monthly series. Nothing if that month was never published.
export function monthBefore(points: Point[], date: string): Point | undefined {
  const at = new Date(time(date));
  at.setUTCMonth(at.getUTCMonth() - 1);
  const target = at.toISOString().slice(0, 10);
  return points.find((p) => p.date === target);
}

// How much a monthly series moved each month.
export const monthlyMoves = (points: Point[]): Reading[] =>
  withGaps(points).map((r) => {
    const before = monthBefore(points, r.date);
    return { date: r.date, value: r.value === null || !before ? null : r.value - before.value };
  });

// Every month of a monthly series, with null where nothing was published, so a chart
// shows a gap instead of drawing a line across it.
export function withGaps(points: Point[]): Reading[] {
  const byDate = new Map(points.map((p) => [p.date, p.value]));
  const out: Reading[] = [];
  const end = latest(points).date;
  const at = new Date(`${points[0].date}T00:00:00Z`);
  for (;;) {
    const date = at.toISOString().slice(0, 10);
    if (date > end) return out;
    out.push({ date, value: byDate.get(date) ?? null });
    at.setUTCMonth(at.getUTCMonth() + 1);
  }
}

export const yearlyChanges = (points: Point[]): Reading[] =>
  withGaps(points).map((r) => ({ date: r.date, value: r.value === null ? null : (yearlyChange(points, r.date) ?? null) }));
