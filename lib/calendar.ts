import type { SignalId } from "./charts";
import { DAY, latest, time } from "./facts";
import type { Data, SeriesKey } from "./series";

// When each report comes out, from the agencies' own calendars. Add the next year's dates
// every December: bls.gov/schedule, bea.gov/news/schedule, census.gov/retail and
// federalreserve.gov/monetarypolicy/fomccalendars.htm.
const MONTHLY = {
  jobs: ["2026-12-04", "2027-01-08", "2027-02-05", "2027-03-05", "2027-04-02", "2027-05-07", "2027-06-04", "2027-07-02", "2027-08-06", "2027-09-03", "2027-10-08", "2027-11-05", "2027-12-03"],
  prices: ["2026-12-10", "2027-01-13", "2027-02-11", "2027-03-10", "2027-04-13", "2027-05-12", "2027-06-10", "2027-07-14", "2027-08-11", "2027-09-14", "2027-10-14", "2027-11-10", "2027-12-10"],
  spending: ["2026-12-16", "2027-01-15", "2027-02-17", "2027-03-16", "2027-04-16", "2027-05-14", "2027-06-16", "2027-07-16", "2027-08-16", "2027-09-16", "2027-10-15", "2027-11-16", "2027-12-15"],
  pce: ["2026-12-23", "2027-01-28", "2027-02-25", "2027-03-31", "2027-04-29", "2027-05-27", "2027-06-25", "2027-07-29", "2027-08-25", "2027-09-30", "2027-10-28", "2027-11-24", "2027-12-22"],
};
// Only the first look at each quarter. The second and third looks revise the same number.
const GROWTH = ["2027-01-28", "2027-04-29", "2027-07-29", "2027-10-28"];
const FED = ["2026-12-09", "2027-01-27", "2027-03-17", "2027-04-28", "2027-06-09", "2027-07-28", "2027-09-15", "2027-10-27", "2027-11-17"];
const FIRST = "2026-12-07";
const END = "2027-12-31";
// Jobless claims come out on Thursdays, or the day before when Thursday is a holiday.
const EARLY_CLAIMS: Record<string, string> = { "2026-12-24": "2026-12-23", "2027-11-11": "2027-11-10", "2027-11-25": "2027-11-24" };

// `period` is the date the new number will carry in the data. It's how the app knows a
// report really came out, instead of trusting the calendar.
export type Release = { id: SignalId; date: string; period: string };
export const addDays = (date: string, days: number) => new Date(time(date) + days * DAY).toISOString().slice(0, 10);
const monthsBack = (date: string, months: number) => {
  const at = new Date(time(`${date.slice(0, 7)}-01`));
  at.setUTCMonth(at.getUTCMonth() - months);
  return at.toISOString().slice(0, 10);
};

export const RELEASES: Release[] = [
  ...Object.entries(MONTHLY).flatMap(([id, dates]) => dates.map((date) => ({ id: id as SignalId, date, period: monthsBack(date, 1) }))),
  ...GROWTH.map((date) => ({ id: "growth" as const, date, period: monthsBack(date, 3) })),
  // A decision takes effect the next day.
  ...FED.map((date) => ({ id: "rates" as const, date, period: addDays(date, 1) })),
];
for (let monday = FIRST; monday <= END; monday = addDays(monday, 7)) {
  RELEASES.push({ id: "gas", date: monday, period: monday });
  const thursday = addDays(monday, 3);
  RELEASES.push({ id: "claims", date: EARLY_CLAIMS[thursday] ?? thursday, period: addDays(monday, -2) });
}
RELEASES.sort((a, b) => a.date.localeCompare(b.date));

export const MAIN: Record<SignalId, SeriesKey> = { jobs: "payrolls", claims: "claims", prices: "cpi", pce: "pce", gas: "gas", spending: "spending", rates: "rateHigh", growth: "gdp" };
export const BIG: SignalId[] = ["jobs", "prices", "rates", "growth"];

// Today where the reports come out.
export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());

export type Status = "ahead" | "due" | "late";

export function schedule(d: Data, now = today()) {
  const isOut = (r: Release) => latest(d[MAIN[r.id]]).date >= r.period;
  const ids = Object.keys(MAIN) as SignalId[];
  const next = ids
    .flatMap((id) => RELEASES.find((r) => r.id === id && !isOut(r)) ?? [])
    .map((r) => ({ ...r, status: (r.date > now ? "ahead" : r.date >= addDays(now, -1) ? "due" : "late") as Status }))
    .sort((a, b) => a.date.localeCompare(b.date));
  const all = ids.flatMap((id) => RELEASES.findLast((r) => r.id === id && isOut(r)) ?? []).sort((a, b) => b.date.localeCompare(a.date));
  const fresh = all.filter((r) => r.date >= addDays(now, -6));
  return { out: fresh.length >= 3 ? fresh : all.slice(0, 3), next, big: next.find((r) => BIG.includes(r.id)) };
}
