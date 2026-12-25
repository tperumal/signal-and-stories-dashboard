import { chartFor, SIGNAL_IDS, type ChartSpec, type SignalId } from "./charts";
import { latest, sharedYear, yearBefore, yearlyChange } from "./facts";
import { billions, day, dollars, month, percent, quarter, size, thousands, upDown, wholeDollars } from "./format";
import type { Data } from "./series";

export type Signal = {
  id: SignalId;
  name: string;
  color: "orange" | "blue" | "green" | "yellow" | "purple" | "pink";
  value: string;
  tileValue?: string; // a shorter form when the full number won't fit the tile
  tile: string; // under the number on the home page
  date: string;
  measures: string;
  read: string;
  hides: string;
  pair: { id: SignalId; why: string };
  comesOut: string;
  chart: ChartSpec;
};

export function getSignals(d: Data): Signal[] {
  const cpiDate = [...d.cpi].reverse().find((p) => yearlyChange(d.cpi, p.date) !== undefined)!.date;
  const cpi = yearlyChange(d.cpi, cpiDate)!;
  const pay = sharedYear(d.pay, d.cpi);
  const spend = sharedYear(d.spending, d.cpi);
  const was = (key: "gas" | "unemployment" | "homes") => yearBefore(d[key], latest(d[key]).date)?.value;
  const from = (now: number, then: number | undefined, show: (n: number) => string) =>
    then === undefined || show(now) === show(then) ? "same as a year ago" : `${now > then ? "up" : "down"} from ${show(then)}`;
  const gas = latest(d.gas), jobs = latest(d.unemployment), homes = latest(d.homes);

  const all: Record<SignalId, Omit<Signal, "id" | "chart">> = {
    prices: {
      name: "Prices", color: "orange", value: size(cpi), tile: `${cpi < 0 ? "lower" : "higher"} than a year ago`, date: month(cpiDate),
      measures: "The cost of a big basket of everyday things: rent, food, gas, doctor visits. This is the Consumer Price Index, or CPI.",
      read: "It’s a speed, not a price. The Federal Reserve aims for about 2% a year, using a similar measure. Above that, prices are rising faster than it wants.",
      hides: "Your own basket. If rent or groceries take most of your money, your inflation can be higher than this number.",
      pair: { id: "pay", why: "Rising prices hurt less when pay keeps up." }, comesOut: "Every month",
    },
    pay: {
      name: "Pay", color: "blue", value: dollars(latest(d.pay).value), tile: `an hour, ${upDown(pay.a)} in a year`, date: month(latest(d.pay).date),
      measures: "Average pay per hour at private companies, before taxes.",
      read: `Put it next to prices. Pay is ${upDown(pay.a)} and prices are ${upDown(pay.b)}, so an hour of work buys ${pay.real < 0 ? "less" : "more"} than a year ago.`,
      hides: "Who got the raise. An average can climb because high earners did well, or because lower-paid workers lost their jobs.",
      pair: { id: "prices", why: "A raise only counts if it beats prices." }, comesOut: "Every month",
    },
    jobs: {
      name: "Jobs", color: "green", value: percent(jobs.value), tile: `unemployment, ${from(jobs.value, was("unemployment"), percent)}`, date: month(jobs.date),
      measures: "Of everyone who is working or looking for work, the share who can’t find it.",
      read: "Watch the direction over several months. One month’s move of 0.1 is often just noise in the survey.",
      hides: "People who stopped looking, and people stuck in part-time work who want full-time.",
      pair: { id: "pay", why: "When workers are hard to find, pay tends to rise." }, comesOut: "Every month",
    },
    gas: {
      name: "Gas", color: "yellow", value: dollars(gas.value), tile: `a gallon, ${from(gas.value, was("gas"), dollars)}`, date: `Week of ${day(gas.date)}`,
      measures: "The average price of a gallon of regular across the US.",
      read: "It jumps around and follows the seasons, usually peaking around summer. Compare it with the same week a year ago.",
      hides: "Where you live. Taxes and refineries make some states far more expensive than others.",
      pair: { id: "prices", why: "Gas can push overall inflation up or down in a single month." }, comesOut: "Every week",
    },
    homes: {
      name: "New houses", color: "purple", value: wholeDollars(homes.value), tileValue: thousands(homes.value), tile: `middle price, ${from(homes.value, was("homes"), wholeDollars)}`, date: quarter(homes.date),
      measures: "The middle price of newly built houses sold: half cost more, half cost less.",
      read: "Look at a few years at a time. It gets revised, and one quarter can swing on what builders happened to sell.",
      hides: "Existing homes, which are most of the market, and what a mortgage costs each month.",
      pair: { id: "pay", why: "A price only feels high or low next to what people earn." }, comesOut: "Every three months",
    },
    spending: {
      name: "Spending", color: "pink", value: billions(latest(d.spending).value).replace(" billion", "B"), tile: `in a month, ${upDown(spend.a)} in a year`, date: month(latest(d.spending).date),
      measures: "Everything people spent at stores, online shops, gas stations and restaurants.",
      read: `Take out prices first. Spending is ${upDown(spend.a)} and prices are ${upDown(spend.b)}, so people are getting ${spend.real < 0 ? "less" : "more"} for it.`,
      hides: "Most services. Rent, travel and health care aren’t in here.",
      pair: { id: "prices", why: "Higher prices alone can make spending look strong." }, comesOut: "Every month",
    },
  };
  return SIGNAL_IDS.map((id) => ({ id, ...all[id], chart: chartFor(id, d) }));
}
