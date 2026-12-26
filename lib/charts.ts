import { latest, monthlyMoves, recent, sharedYear, withGaps, yearlyChanges, type Reading } from "./facts";
import { percent, units, upDown, type Unit } from "./format";
import type { Data, Point } from "./series";

export type Line = { name: string; value: string; points: Reading[] };
export type ChartSpec = { title: string; note: string; unit: Unit; lines: Line[]; bars?: boolean; weekly?: boolean; quarterly?: boolean };

// The reports the app teaches. Release dates are in calendar.ts.
export const SIGNAL_IDS = ["jobs", "claims", "prices", "pce", "gas", "spending", "rates", "growth"] as const;
export type SignalId = (typeof SIGNAL_IDS)[number];

const one = (name: string, unit: Unit, points: Reading[]): Line[] => [{ name, value: units[unit](points.findLast((p) => p.value !== null)!.value!), points }];
const GAP = " A gap means a month was never published.";
const gapNote = (lines: Line[]) => (lines.some((l) => l.points.slice(1, -1).some((p) => p.value === null)) ? GAP : "");

function versusPrices(name: string, series: Point[], cpi: Point[]): Omit<ChartSpec, "title"> {
  const year = sharedYear(series, cpi);
  const prices = new Map(yearlyChanges(cpi).map((r) => [r.date, r.value]));
  const own = recent(yearlyChanges(series), 3);
  const lines = [
    { name, value: upDown(year.a), points: own },
    { name: "Prices", value: upDown(year.b), points: own.map((r) => ({ date: r.date, value: prices.get(r.date) ?? null })) },
  ];
  return { unit: "percent", lines, note: `Change from a year earlier.${gapNote(lines)}` };
}

export function payChart(d: Data): ChartSpec {
  const y = sharedYear(d.pay, d.cpi);
  return { title: y.real < 0 ? "Prices are growing faster than pay" : "Pay is growing faster than prices", ...versusPrices("Hourly pay", d.pay, d.cpi) };
}

// The Fed's rate is a daily series that changes a few times a year. One point a month is plenty.
const monthEnds = (points: Point[]) => points.filter((p, i) => points[i + 1]?.date.slice(0, 7) !== p.date.slice(0, 7));

export function chartFor(id: SignalId, d: Data): ChartSpec {
  switch (id) {
    case "jobs":
      return { title: "Jobs added or lost each month", note: "The latest months get revised.", unit: "jobs", bars: true, lines: one("Jobs", "jobs", monthlyMoves(d.payrolls).slice(-13)) };
    case "claims":
      return { title: "People filing for unemployment", note: "New claims each week, adjusted for the time of year.", unit: "people", weekly: true, lines: one("Claims", "people", recent(d.claims, 2)) };
    case "prices": {
      const lines = one("Prices", "percent", recent(yearlyChanges(d.cpi), 6));
      return { title: "How fast prices are rising", note: `Change from a year earlier. When this line falls, prices can still be going up, only more slowly.${gapNote(lines)}`, unit: "percent", lines };
    }
    case "pce": {
      const own = recent(yearlyChanges(d.pce), 3);
      const cpi = new Map(yearlyChanges(d.cpi).map((r) => [r.date, r.value]));
      const lines = [...one("Fed’s version", "percent", own), ...one("Usual version", "percent", own.map((r) => ({ date: r.date, value: cpi.get(r.date) ?? null })))];
      return { title: "Two ways to measure inflation", note: `Change from a year earlier.${gapNote(lines)}`, unit: "percent", lines };
    }
    case "gas":
      return { title: "A gallon of regular gas", note: "US average, every week.", unit: "dollars", weekly: true, lines: one("Gas", "dollars", recent(d.gas, 2)) };
    case "spending": {
      const y = sharedYear(d.spending, d.cpi);
      return { title: y.real < 0 ? "Prices are growing faster than spending" : "Spending is growing faster than prices", ...versusPrices("Spending", d.spending, d.cpi) };
    }
    case "rates":
      return { title: "The Fed’s rate", note: "Top of the range, at the end of each month.", unit: "rate", lines: one("The Fed’s rate", "rate", recent(monthEnds(d.rateHigh), 6)) };
    case "growth":
      return { title: "Growth each quarter", note: "Yearly pace, after taking out higher prices. Each number gets revised.", unit: "percent", bars: true, quarterly: true, lines: one("Growth", "percent", d.gdp.slice(-12)) };
  }
}

export function participationChart(d: Data): ChartSpec {
  return {
    title: "Adults working or looking for work",
    note: "Share of people 16 and over.",
    unit: "percent",
    lines: [{ name: "Working or looking", value: percent(latest(d.participation).value), points: recent(withGaps(d.participation), 4) }],
  };
}
