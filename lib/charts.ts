import { recent, withGaps, yearlyChanges, latest, sharedYear, type Reading } from "./facts";
import { monthYear, percent, units, upDown, type Unit } from "./format";
import type { Data, Point } from "./series";

export type Line = { name: string; value: string; points: Reading[] };
export type ChartSpec = { title: string; note: string; unit: Unit; lines: Line[] };

export const SIGNAL_IDS = ["prices", "pay", "jobs", "gas", "homes", "spending"] as const;
export type SignalId = (typeof SIGNAL_IDS)[number];

const one = (name: string, unit: Unit, all: Point[], points: Reading[]): Line[] => [{ name, value: units[unit](latest(all).value), points }];

function versusPrices(name: string, series: Point[], cpi: Point[]): Omit<ChartSpec, "title"> {
  const year = sharedYear(series, cpi);
  const from = yearlyChanges(cpi);
  const prices = new Map(from.map((r) => [r.date, r.value]));
  const own = recent(yearlyChanges(series), 3);
  const lines = [
    { name, value: upDown(year.a), points: own },
    { name: "Prices", value: upDown(year.b), points: own.map((r) => ({ date: r.date, value: prices.get(r.date) ?? null })) },
  ];
  const gap = lines[1].points.some((p, i, all) => p.value === null && i > 0 && i < all.length - 1);
  return { unit: "percent", lines, note: `Change from a year earlier.${gap ? " A gap means a month’s price report is missing." : ""}` };
}

export function chartFor(id: SignalId, d: Data): ChartSpec {
  switch (id) {
    case "prices": {
      const changes = recent(yearlyChanges(d.cpi), 6);
      const last = changes.findLast((r) => r.value !== null)!;
      return {
        title: "How fast prices are rising",
        note: `Change from a year earlier, through ${monthYear(last.date)}. When this line falls, prices are still going up, only more slowly.`,
        unit: "percent",
        lines: [{ name: "Prices", value: upDown(last.value!), points: changes }],
      };
    }
    case "pay": {
      const y = sharedYear(d.pay, d.cpi);
      return { title: y.real < 0 ? "Prices are growing faster than pay" : "Pay is growing faster than prices", ...versusPrices("Hourly pay", d.pay, d.cpi) };
    }
    case "spending": {
      const y = sharedYear(d.spending, d.cpi);
      return { title: y.real < 0 ? "Prices are growing faster than spending" : "Spending is growing faster than prices", ...versusPrices("Spending", d.spending, d.cpi) };
    }
    case "jobs":
      return {
        title: "Unemployment rate",
        note: "People out of work and looking, as a share of everyone working or looking.",
        unit: "percent",
        lines: one("Unemployment", "percent", d.unemployment, recent(withGaps(d.unemployment), 4)),
      };
    case "gas":
      return { title: "A gallon of regular gas", note: "US average, every week.", unit: "dollars", lines: one("Gas", "dollars", d.gas, recent(d.gas, 2)) };
    case "homes":
      return { title: "The middle price of a new house", note: "Newly built houses only, every quarter.", unit: "wholeDollars", lines: one("New houses", "wholeDollars", d.homes, recent(d.homes, 8)) };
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
