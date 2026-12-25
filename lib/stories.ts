import { chartFor, participationChart, type ChartSpec, type SignalId } from "./charts";
import { isRecord, latest, pct, recent, sharedYear, yearBefore, yearlyChange } from "./facts";
import { billions, dollars, month, percent, quarter, size, wholeDollars } from "./format";
import type { Data } from "./series";

export type Verdict = "holds" | "but" | "no";
export const VERDICTS: Record<Verdict, string> = { holds: "Holds up", but: "True, but", no: "Doesn’t hold up" };

export type Take = {
  headline: string;
  verdict: Verdict;
  short: string; // one line, for the home page
  lead: string; // the answer, under the headline
  isTrue: string;
  missing: string;
  trick: string;
  ask: { when: string; what: string };
  signal: SignalId;
  chart: ChartSpec;
};
export type Story = Take & { id: string };

// Each story is a headline you hear again and again. The verdict is worked out from the
// latest data every time, so it changes when the numbers do.
const pay = (d: Data): Take => {
  const y = sharedYear(d.pay, d.cpi);
  const now = latest(d.pay);
  const then = yearBefore(d.pay, now.date);
  const behind = y.real < 0;
  return {
    headline: "Paychecks just hit a record high",
    verdict: !isRecord(d.pay) ? "no" : behind ? "but" : "holds",
    short: behind ? "Prices went up more." : "Pay is ahead of prices, too.",
    lead: `An hour of work buys about ${size(y.real)} ${behind ? "less" : "more"} than it did a year ago.`,
    isTrue: `Average hourly pay was ${dollars(now.value)} in ${month(now.date)}${then ? `, against ${dollars(then.value)} a year earlier` : ""}.`,
    missing: `Prices. Over the year to ${month(y.date)}, pay rose ${size(y.a)} and prices rose ${size(y.b)}.`,
    trick: "Pay almost never falls, so it sets a “record” most months. The word tells you very little.",
    ask: { when: "record high", what: "Ask whether it’s adjusted for inflation." },
    signal: "pay",
    chart: chartFor("pay", d),
  };
};

const gas = (d: Data): Take => {
  const now = latest(d.gas);
  const then = yearBefore(d.gas, now.date);
  const peak = recent(d.gas, 1).reduce((a, b) => (b.value > a.value ? b : a));
  const drop = pct(now.value, peak.value);
  const year = then ? pct(now.value, then.value) : 0;
  const falling = drop < -5 && now.value < d.gas[d.gas.length - 5].value;
  return {
    headline: "Gas prices are tumbling",
    verdict: !falling ? "no" : year > 1 ? "but" : "holds",
    short: falling ? (year > 1 ? `Still ${size(year)} higher than a year ago.` : "Down from a year ago, too.") : "They aren’t falling right now.",
    lead: `Gas is ${dollars(now.value)} a gallon. A year ago it was ${then ? dollars(then.value) : "not published"}.`,
    isTrue: `The price is down ${size(drop)} from its high of ${dollars(peak.value)} in ${month(peak.date)}.`,
    missing: `The starting point. Compared with a year ago, gas is ${size(year)} ${year > 0 ? "more" : "less"} expensive.`,
    trick: "Measure from the highest point and almost any price looks like it’s crashing.",
    ask: { when: "tumbling” or “soaring", what: "Ask what day they started counting from." },
    signal: "gas",
    chart: chartFor("gas", d),
  };
};

const jobs = (d: Data): Take => {
  const now = latest(d.unemployment);
  const then = yearBefore(d.unemployment, now.date) ?? now;
  const inNow = latest(d.participation);
  const inThen = yearBefore(d.participation, inNow.date) ?? inNow;
  const falling = now.value < then.value;
  const fewer = inNow.value < inThen.value;
  return {
    headline: "Unemployment is falling",
    verdict: !falling ? "no" : fewer ? "but" : "holds",
    short: !falling ? "It’s no lower than a year ago." : fewer ? "A smaller share of adults is working or looking." : "And no smaller a share of adults is working or looking.",
    lead: `The rate is ${percent(now.value)}. A year ago it was ${percent(then.value)}.`,
    isTrue: `Unemployment went from ${percent(then.value)} to ${percent(now.value)} over the year to ${month(now.date)}.`,
    missing: `Who gets counted. The share of adults working or looking for work went from ${percent(inThen.value)} to ${percent(inNow.value)}. Some of that is people retiring.`,
    trick: "Someone who gives up looking isn’t “unemployed” anymore. The rate can fall without anyone getting a job.",
    ask: { when: "unemployment fell", what: "Ask whether more people are working, or fewer are looking." },
    signal: "jobs",
    chart: participationChart(d),
  };
};

const inflation = (d: Data): Take => {
  const nowDate = [...d.cpi].reverse().find((p) => yearlyChange(d.cpi, p.date) !== undefined)!.date;
  const now = yearlyChange(d.cpi, nowDate)!;
  const before = yearBefore(d.cpi, nowDate);
  const then = before && yearlyChange(d.cpi, before.date);
  const cooling = then !== undefined && now < then;
  return {
    headline: "Inflation is coming down",
    verdict: !cooling ? "no" : now > 0 ? "but" : "holds",
    short: cooling ? "Prices are still rising, only more slowly." : "It’s higher than it was a year ago.",
    lead: `Prices rose ${size(now)} over the past year.${then === undefined ? "" : ` The year before, they rose ${size(then)}.`}`,
    isTrue: cooling ? "Prices are rising more slowly than they were a year ago." : "It may have dipped from one month to the next. Over a year, it’s up.",
    missing: `Inflation is a speed. Even when it slows down, prices keep going up. In ${month(nowDate)} they were ${size(now)} higher than a year earlier.`,
    trick: "“Inflation is down” sounds like “prices are down”. They’re almost never the same thing.",
    ask: { when: "inflation fell", what: "Ask whether prices fell, or just rose more slowly." },
    signal: "prices",
    chart: chartFor("prices", d),
  };
};

const homes = (d: Data): Take => {
  const now = latest(d.homes);
  const then = yearBefore(d.homes, now.date) ?? now;
  const change = pct(now.value, then.value);
  return {
    headline: "Home prices are falling",
    verdict: change < 0 ? "but" : "no",
    short: change < 0 ? "This number only covers new houses." : "The usual number went up over the year.",
    lead: `The middle price of a new house was ${wholeDollars(now.value)} in ${quarter(now.date)}, ${change < 0 ? "down" : "up"} ${size(change)} in a year.`,
    isTrue: `The median went from ${wholeDollars(then.value)} to ${wholeDollars(now.value)} over the year.`,
    missing: "Most homes. This figure counts newly built houses, and most homes that sell aren’t new.",
    trick: "A median moves when the mix changes. If builders sell more small houses, it drops even if no single house got cheaper.",
    ask: { when: "home prices fell", what: "Ask which homes: new or existing, and where." },
    signal: "homes",
    chart: chartFor("homes", d),
  };
};

const spending = (d: Data): Take => {
  const y = sharedYear(d.spending, d.cpi);
  const now = latest(d.spending);
  const record = isRecord(d.spending);
  return {
    headline: "Shoppers are spending more than ever",
    verdict: !record ? "no" : y.real > 0 ? "holds" : "but",
    short: !record ? "Sales are below their high." : y.real > 0 ? "Even after rising prices." : "Only because prices rose.",
    lead: `After taking out higher prices, spending is ${y.real < 0 ? "down" : "up"} about ${size(y.real)} from a year ago.`,
    isTrue: `Stores and restaurants took in ${billions(now.value)} in ${month(now.date)}.`,
    missing: `Prices. Over the year to ${month(y.date)}, spending rose ${size(y.a)} and prices rose ${size(y.b)}.`,
    trick: "Paying more for the same cart of groceries counts as “spending more”.",
    ask: { when: "record spending", what: "Ask whether people bought more, or just paid more." },
    signal: "spending",
    chart: chartFor("spending", d),
  };
};

const BUILD = { "record-pay": pay, "gas-tumbling": gas, "unemployment-falling": jobs, "inflation-down": inflation, "home-prices-falling": homes, "record-spending": spending };
export const STORY_IDS = Object.keys(BUILD) as (keyof typeof BUILD)[];
export const getStories = (d: Data): Story[] => STORY_IDS.map((id) => ({ id, ...BUILD[id](d) }));
