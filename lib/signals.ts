import { chartFor, SIGNAL_IDS, type ChartSpec, type SignalId } from "./charts";
import { latest, monthBefore, monthlyMoves, pct, recent, sharedYear, yearBefore, yearlyChange, yearlyChanges } from "./facts";
import { day, dollars, jobCount, jobs, month, people, percent, quarter, rate, signed, size, upDown } from "./format";
import type { Data, Point } from "./series";

export type Step = { name: string; value: string; text: string };
export type Signal = {
  id: SignalId;
  name: string;
  title: string; // finishes "How to read …"
  often: string;
  value: string;
  when: string; // what the number covers, from the data itself
  short: string; // one line, for "Just out"
  question: string; // one line, for "Coming up"
  hook?: string; // for the big block on the home page
  measures: string;
  steps: [Step, Step, Step];
  trap: string;
  chart: ChartSpec;
};

const direction = (now: number, then: number, show: (n: number) => string) =>
  show(now) === show(then) ? "The same as" : now > then ? `Up from ${show(then)}` : `Down from ${show(then)}`;
const buys = (real: number) => (Math.abs(real) < 0.05 ? "about the same as" : real < 0 ? "less than" : "more than");

// The most recent month with a yearly change: a month can be missing.
function lastYearly(points: Point[]) {
  const r = yearlyChanges(points).findLast((p) => p.value !== null)!;
  return { date: r.date, value: r.value! };
}

export function getSignals(d: Data): Signal[] {
  const cpi = lastYearly(d.cpi);
  const pce = lastYearly(d.pce);
  const pay = sharedYear(d.pay, d.cpi);

  // Jobs
  const moves = monthlyMoves(d.payrolls).filter((m) => m.value !== null);
  const added = moves[moves.length - 1];
  const average = moves.slice(-3).reduce((sum, m) => sum + m.value!, 0) / 3;
  const out = latest(d.unemployment);
  const outYear = yearBefore(d.unemployment, out.date);
  const outMonth = monthBefore(d.unemployment, out.date);
  const apart = outMonth && added.date === out.date && Math.sign(added.value!) === Math.sign(out.value - outMonth.value) && added.value !== 0;
  const didJobs = `employers ${added.value! < 0 ? "cut" : "added"} ${jobCount(added.value!)} jobs`;
  const didRate = !outMonth ? `unemployment was ${percent(out.value)}` : out.value === outMonth.value ? `unemployment stayed at ${percent(out.value)}` : `unemployment ${out.value < outMonth.value ? "fell" : "rose"} to ${percent(out.value)}`;

  // Weekly numbers
  const claims = latest(d.claims);
  const claimsYear = yearBefore(d.claims, claims.date);
  const fourWeeks = d.claims.slice(-4).reduce((sum, p) => sum + p.value, 0) / 4;
  const decade = recent(d.claims, 10).map((p) => p.value);
  const claimsShort =
    claims.value <= Math.min(...decade) ? "The fewest in ten years. Few people are losing their jobs."
    : claimsYear ? `${Math.abs(pct(claims.value, claimsYear.value)) < 0.05 ? "The same as" : `${size(pct(claims.value, claimsYear.value))} ${claims.value < claimsYear.value ? "fewer" : "more"} than`} a year ago.`
    : "People who just filed for unemployment.";
  const gas = latest(d.gas);
  const gasYear = yearBefore(d.gas, gas.date);
  const cents = Math.round((gas.value - d.gas[d.gas.length - 2].value) * 100);
  const gasWeek = cents === 0 ? "The same as a week earlier" : `${cents > 0 ? "Up" : "Down"} ${Math.abs(cents)} ${Math.abs(cents) === 1 ? "cent" : "cents"} in a week`;
  const gasHigh = recent(d.gas, 1).reduce((a, b) => (b.value > a.value ? b : a));

  // Prices and spending
  const cpiMonth = monthBefore(d.cpi, latest(d.cpi).date);
  const cpiMove = cpiMonth && pct(latest(d.cpi).value, cpiMonth.value);
  const spend = sharedYear(d.spending, d.cpi);
  const spendYear = yearlyChange(d.spending) ?? spend.a;

  // The Fed and growth
  const high = latest(d.rateHigh), low = latest(d.rateLow);
  const range = `${rate(low.value)} to ${rate(high.value)}`;
  const changed = d.rateHigh.findLastIndex((p, i) => i > 0 && p.value !== d.rateHigh[i - 1].value);
  const change = changed > 0 ? { date: d.rateHigh[changed].date, by: d.rateHigh[changed].value - d.rateHigh[changed - 1].value } : undefined;
  const lastMove = change ? `${change.by > 0 ? "It last raised the rate" : "It last cut the rate"} in ${month(change.date)} ${change.date.slice(0, 4)}.` : "It hasn’t changed the rate in years.";
  const gdp = latest(d.gdp);
  const plain = ((1 + gdp.value / 100) ** 0.25 - 1) * 100;
  const four = d.gdp.slice(-4);
  const year = (four.reduce((total, q) => total * (1 + q.value / 100) ** 0.25, 1) - 1) * 100;
  const grew = (n: number) => `${n < 0 ? "shrank" : "grew"} ${size(n)}`;

  const all: Record<SignalId, Omit<Signal, "id" | "chart">> = {
    jobs: {
      name: "Jobs report", title: "the jobs report", often: "Once a month, usually the first Friday", value: jobs(added.value!), when: month(added.date),
      short: `Jobs ${added.value! < 0 ? "lost" : "added"} in the month. Unemployment is ${percent(out.value)}.`,
      question: "Are employers hiring?",
      hook: `Last time, ${didJobs} and ${didRate}. Learn to read it before it lands.`,
      measures: "How many people have jobs, how many want one, and what an hour of work pays.",
      steps: [
        { name: "Jobs added", value: jobs(added.value!), text: `One month jumps around, so average the last three: ${jobs(average)} a month. That’s ${average < 0 ? "a shrinking job market" : average < 75 ? "slow hiring" : average < 200 ? "steady hiring" : "strong hiring"}.` },
        { name: "Unemployment", value: percent(out.value), text: `${outYear ? `${direction(out.value, outYear.value, percent)} a year ago. ` : ""}It only counts people looking for work, so it can fall because people stop looking.` },
        { name: "Hourly pay", value: signed(pay.a), text: `Over the year to ${month(pay.date)}. Prices ${pay.b < 0 ? "fell" : "rose"} ${size(pay.b)}, so an hour of work buys ${buys(pay.real)} it did.` },
      ],
      trap: `Jobs and unemployment come from two different surveys. One asks employers and the other asks households. ${apart ? `In ${month(out.date)}, ${didJobs} while ${didRate}. A story that gives you only one is leaving something out.` : "They can point in different directions, so a story that gives you only one is leaving something out."}`,
    },
    claims: {
      name: "Jobless claims", title: "jobless claims", often: "Every Thursday", value: people(claims.value), when: `Week ending ${day(claims.date)}`,
      short: claimsShort, question: "Are layoffs picking up?",
      measures: "How many people filed for unemployment for the first time. It’s the earliest sign of layoffs.",
      steps: [
        { name: "This week", value: people(claims.value), text: claimsShort },
        { name: "Four-week average", value: people(fourWeeks), text: "One week is bumpy, holidays above all. The average shows whether anything really changed." },
        { name: "A year ago", value: claimsYear ? people(claimsYear.value) : "Missing", text: "Compare with the same week last year. More people filing than a year ago means layoffs are growing." },
      ],
      trap: "“Claims jump” is often about a storm or a holiday. If the four-week average hasn’t moved, neither has the story.",
    },
    prices: {
      name: "Inflation", title: "inflation", often: "Once a month, near the middle", value: percent(cpi.value), when: month(cpi.date),
      short: `Prices compared with a year ago. ${cpiMove === undefined ? "" : `Over the month, they were ${upDown(cpiMove)}.`}`.trim(),
      question: `Prices were ${upDown(cpi.value)} over the year last time.`,
      hook: `Last time, prices were ${upDown(cpi.value)} over the year. Learn to read it before it lands.`,
      measures: "The cost of a big basket of everyday things: rent, food, gas, doctor visits. Its full name is the Consumer Price Index, or CPI.",
      steps: [
        { name: "Over a year", value: signed(cpi.value), text: "Start here. It’s a speed, not a price: how much more the same basket costs than a year ago." },
        { name: "Over a month", value: cpiMove === undefined ? "Missing" : signed(cpiMove), text: "The newest clue, and the noisiest. Gas alone can swing it. Look for three months in a row going the same way." },
        { name: "Pay, over a year", value: signed(pay.a), text: `Rising prices hurt less when pay keeps up. Right now an hour of work buys ${buys(pay.real)} it did a year ago.` },
      ],
      trap: "“Inflation is falling” sounds like prices are falling. It usually means they’re still going up, only more slowly.",
    },
    pce: {
      name: "Inflation, the Fed’s version", title: "the Fed’s inflation number", often: "Once a month, near the end", value: percent(pce.value), when: month(pce.date),
      short: "Prices compared with a year ago. The Fed wants 2%.", question: "How far is it from the Fed’s 2%?",
      measures: "Prices again, with a wider basket that shifts as people change what they buy. It’s called PCE, and it’s the one the Federal Reserve aims at.",
      steps: [
        { name: "Over a year", value: signed(pce.value), text: `The Fed’s goal is 2%. This is ${Math.abs(pce.value - 2) < 0.05 ? "right on it" : pce.value > 2 ? "above it" : "below it"}.` },
        { name: "The usual version", value: signed(cpi.value), text: `That’s CPI, for ${month(cpi.date)}. The two rarely match, because they weigh things like rent differently.` },
        { name: "The Fed’s rate", value: rate(high.value), text: "When this number stays above 2%, the Fed is more likely to raise its rate or keep it high." },
      ],
      trap: "Stories switch between the two inflation numbers without saying so. Before you compare two stories, check they’re using the same one.",
    },
    gas: {
      name: "Gas prices", title: "gas prices", often: "Every Monday", value: dollars(gas.value), when: `Week of ${day(gas.date)}`,
      short: `${gasWeek}.${gasYear ? ` It was ${dollars(gasYear.value)} a year ago.` : ""}`, question: "What’s a gallon of regular?",
      measures: "The average price of a gallon of regular across the US.",
      steps: [
        { name: "This week", value: dollars(gas.value), text: `${gasWeek}. It moves all the time, so one week tells you little.` },
        { name: "A year ago", value: gasYear ? dollars(gasYear.value) : "Missing", text: "The fairest comparison. Gas follows the seasons, so match the same week." },
        { name: "The year’s high", value: dollars(gasHigh.value), text: `That was the week of ${day(gasHigh.date)}. Stories about falling prices like to start counting there.` },
      ],
      trap: "Measure from the highest point and almost any price looks like it’s crashing. Ask what day they started counting from.",
    },
    spending: {
      name: "Retail sales", title: "retail sales", often: "Once a month, near the middle", value: signed(spendYear), when: month(latest(d.spending).date),
      short: "Spending compared with a year ago, before taking out higher prices.", question: "Are people still spending?",
      measures: "Everything people spent at stores, online shops, gas stations and restaurants. Most services, like rent and travel, aren’t in it.",
      steps: [
        { name: "Spending, over a year", value: signed(spend.a), text: `The change in dollars over the year to ${month(spend.date)}.` },
        { name: "Prices, same year", value: signed(spend.b), text: "Paying more for the same cart of groceries counts as spending more." },
        { name: "What’s left", value: signed(spend.real), text: `Roughly how much ${spend.real < 0 ? "less" : "more"} people are really buying. This is the number to remember.` },
      ],
      trap: "Retail sales count dollars, not things. “Record spending” can just mean record prices.",
    },
    rates: {
      name: "The Fed’s rate", title: "the Fed’s rate", often: "Eight times a year", value: rate(high.value), when: "Top of the range",
      short: lastMove, question: lastMove,
      hook: `The rate is ${range}. ${lastMove} Learn to read the decision before it lands.`,
      measures: "What banks charge each other to borrow overnight. The Federal Reserve sets it, and credit cards and car loans tend to follow.",
      steps: [
        { name: "The range", value: rate(high.value), text: `The Fed picks a range, not one number. Right now it’s ${range}.` },
        { name: "The last change", value: change ? `${change.by > 0 ? "+" : "−"}${Math.abs(change.by).toFixed(2)}` : "None", text: `${change ? "In percentage points. " : ""}${lastMove} Most meetings end with a quarter point or no change.` },
        { name: "Inflation it watches", value: percent(pce.value), text: "The Fed wants 2%. Raising the rate slows borrowing and spending, which cools prices. Cutting it does the opposite." },
      ],
      trap: "“The Fed cut rates” doesn’t mean your mortgage gets cheaper. Mortgages follow longer-term rates, which can move the other way.",
    },
    growth: {
      name: "GDP", title: "GDP", often: "Every three months, then revised twice", value: signed(gdp.value), when: quarter(gdp.date),
      short: "How fast the economy grew, as a yearly pace.", question: "Is the economy growing?",
      hook: `Last time, the economy ${gdp.value < 0 ? "shrank" : "grew"} at a yearly pace of ${size(gdp.value)}. Learn to read it before it lands.`,
      measures: "Everything the country makes and does, added up, after taking out higher prices.",
      steps: [
        { name: "The headline pace", value: signed(gdp.value), text: "This is what a whole year would look like if every quarter matched this one. It isn’t what happened in three months." },
        { name: "The quarter itself", value: signed(plain), text: `The economy really ${grew(plain)} from one quarter to the next.` },
        { name: "The past year", value: signed(year), text: "Four quarters put together. It’s steadier, and a better guide than any single one." },
      ],
      trap: "Many countries report the quarter itself, and the US reports a yearly pace. Put them side by side and the US looks about four times faster than it is.",
    },
  };
  return SIGNAL_IDS.map((id) => ({ id, ...all[id], chart: chartFor(id, d) }));
}
