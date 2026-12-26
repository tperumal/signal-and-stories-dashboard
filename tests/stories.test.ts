import { describe, expect, it } from "vitest";
import { addDays, RELEASES, schedule } from "@/lib/calendar";
import { checkStory, factSheet, madeUp } from "@/lib/check";
import { withGaps, yearBefore, yearlyChanges } from "@/lib/facts";
import type { Data, Point } from "@/lib/series";
import { getSignals } from "@/lib/signals";
import { getStories } from "@/lib/stories";

// 36 months ending November 2026, growing by `rate` percent a year.
const monthly = (start: number, rate: number): Point[] =>
  Array.from({ length: 36 }, (_, i) => ({
    date: new Date(Date.UTC(2023, 11 + i, 1)).toISOString().slice(0, 10),
    value: start * (1 + rate / 100) ** (i / 12),
  }));
const weekly = (values: number[]): Point[] =>
  values.map((value, i) => ({ date: new Date(Date.UTC(2026, 11, 21) - (values.length - 1 - i) * 7 * 86_400_000).toISOString().slice(0, 10), value }));

const data = (over: Partial<Data> = {}): Data => ({
  cpi: monthly(300, 4),
  pay: monthly(35, 3),
  unemployment: monthly(5, -10),
  participation: monthly(63, -1),
  gas: weekly([...Array(60).fill(3), 4.5, 4.2, 4, 3.8, 3.5]),
  payrolls: monthly(158000, 0.5),
  claims: weekly([...Array(60).fill(220000), 215000, 210000, 205000, 200000]).map((p) => ({ ...p, date: addDays(p.date, -2) })),
  pce: monthly(125, 3),
  gdp: ["2025-10-01", "2026-01-01", "2026-04-01", "2026-07-01"].map((date, i) => ({ date, value: i + 1 })),
  rateLow: [{ date: "2026-12-09", value: 3.75 }, { date: "2026-12-10", value: 4 }],
  rateHigh: [{ date: "2026-12-09", value: 4 }, { date: "2026-12-10", value: 4.25 }],
  spending: monthly(700000, 6),
  ...over,
});
const verdict = (id: string, d: Data) => getStories(d).find((s) => s.id === id)!.verdict;

describe("verdicts follow the data", () => {
  it("pay: a record that loses to prices is only half the story", () => {
    expect(verdict("record-pay", data())).toBe("but");
    expect(verdict("record-pay", data({ pay: monthly(35, 6) }))).toBe("holds");
    expect(verdict("record-pay", data({ pay: monthly(35, -1) }))).toBe("no");
  });
  it("gas: down from a peak, up on the year", () => {
    expect(verdict("gas-tumbling", data())).toBe("but");
    expect(verdict("gas-tumbling", data({ gas: weekly([...Array(60).fill(4), 3.8, 3.6, 3.4, 3.2, 3]) }))).toBe("holds");
    expect(verdict("gas-tumbling", data({ gas: weekly(Array(65).fill(3)) }))).toBe("no");
  });
  it("jobs: a falling rate with fewer people in the market", () => {
    expect(verdict("unemployment-falling", data())).toBe("but");
    expect(verdict("unemployment-falling", data({ participation: monthly(60, 1) }))).toBe("holds");
    expect(verdict("unemployment-falling", data({ unemployment: monthly(4, 5) }))).toBe("no");
  });
  it("spending: compared after prices", () => {
    expect(verdict("record-spending", data())).toBe("holds");
    expect(verdict("record-spending", data({ spending: monthly(700000, 2) }))).toBe("but");
  });
});

describe("missing months", () => {
  const holed = monthly(300, 4).filter((p) => p.date !== "2025-10-01");
  it("never compares with a different month", () => {
    expect(yearBefore(holed, "2026-10-01")).toBeUndefined();
    expect(yearlyChanges(holed).find((r) => r.date === "2026-10-01")!.value).toBeNull();
  });
  it("shows as a gap", () => expect(withGaps(holed).find((r) => r.date === "2025-10-01")!.value).toBeNull());
  it("compares pay and prices over the same year", () => {
    const upToOctober = monthly(300, 4).filter((p) => p.date !== "2025-10-01" && p.date <= "2026-10-01");
    expect(getStories(data({ cpi: upToOctober }))[0].missing).toContain("September");
  });
});

it("never prints a broken number", () => {
  const text = JSON.stringify([getStories(data()), getSignals(data())]);
  expect(text).not.toMatch(/NaN|undefined|Infinity/);
});

describe("the calendar", () => {
  const find = (list: { id: string }[], id: string) => list.find((r) => r.id === id);
  it("goes by the data, so a report is only out once its number is in", () => {
    const d = data();
    expect(find(schedule(d, "2026-12-26").next, "jobs")).toMatchObject({ date: "2027-01-08", status: "ahead" });
    expect(find(schedule(d, "2027-01-08").next, "jobs")).toMatchObject({ date: "2027-01-08", status: "due" });
    expect(find(schedule(d, "2027-01-20").next, "jobs")).toMatchObject({ date: "2027-01-08", status: "late" });
    const arrived = data({ payrolls: [...d.payrolls, { date: "2026-12-01", value: 160000 }] });
    expect(find(schedule(arrived, "2027-01-08").next, "jobs")).toMatchObject({ date: "2027-02-05" });
    expect(find(schedule(arrived, "2027-01-08").out, "jobs")).toMatchObject({ date: "2027-01-08" });
  });
  it("shows this week's reports, newest first, and the next big one", () => {
    const { out, big } = schedule(data(), "2026-12-26");
    expect(out.map((r) => r.id)).toEqual(["claims", "pce", "gas"]);
    expect(big).toMatchObject({ id: "jobs", date: "2027-01-08" });
  });
  it("only has weekday dates, and one date per number", () => {
    for (const r of RELEASES) expect([1, 2, 3, 4, 5]).toContain(new Date(r.date).getUTCDay());
    const keys = RELEASES.map((r) => r.id + r.period);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("guides follow the data", () => {
  const guide = (id: string, over: Partial<Data> = {}) => getSignals(data(over)).find((s) => s.id === id)!;
  const step = (points: Point[], by: number) => [...points.slice(0, -1), { ...points[points.length - 1], value: points[points.length - 2].value + by }];
  it("jobs: gains, losses, and the two surveys disagreeing", () => {
    expect(guide("jobs").steps[0].value).toMatch(/^\+/);
    const lost = guide("jobs", { payrolls: step(monthly(158000, 0.5), -6) });
    expect(lost.steps[0].value).toBe("−6,000");
    expect(lost.trap).toContain("cut 6,000 jobs while unemployment fell");
    expect(guide("jobs", { payrolls: step(monthly(158000, 0.5), -6), unemployment: monthly(4, 5) }).trap).toContain("can point in different directions");
  });
  it("claims: only calls it a low when it is one", () => {
    expect(guide("claims").short).toContain("fewest in ten years");
    expect(guide("claims", { claims: weekly([...Array(60).fill(200000), 250000]) }).short).toBe("25.0% more than a year ago.");
  });
  it("rates and growth read both ways", () => {
    expect(guide("rates").question).toBe("It last raised the rate in December 2026.");
    expect(guide("rates", { rateHigh: [{ date: "2027-01-27", value: 4.25 }, { date: "2027-01-28", value: 4 }] }).question).toContain("cut the rate in January 2027");
    expect(guide("growth", { gdp: [{ date: "2026-04-01", value: 1 }, { date: "2026-07-01", value: -2 }] }).hook).toContain("shrank at a yearly pace of 2.0%");
  });
  it("prices: leaves out the monthly move when a month is missing", () => {
    expect(guide("prices", { cpi: monthly(300, 4).filter((p) => p.date !== "2026-10-01") }).steps[1].value).toBe("Missing");
  });
});

describe("checking a story", () => {
  const good = { covered: true, verdict: "but", lead: "Prices rose faster.", isTrue: "Pay is a record.", missing: "Prices.", trick: "Records are common.", phrase: "record high", ask: "Ask about inflation.", chart: "pay" };
  const fake = (...answers: object[]) => {
    const calls: { messages: { content: string }[] }[] = [];
    const parse = async (body: (typeof calls)[number]) => {
      calls.push(body);
      return { stop_reason: "end_turn", parsed_output: answers[calls.length - 1] };
    };
    return { calls, client: { beta: { messages: { parse } } } as unknown as Parameters<typeof checkStory>[2] };
  };

  it("spots numbers that aren't in the facts or the story", () => {
    const facts = factSheet(data());
    expect(madeUp("Up 98.7% since 1492", facts, "")).toEqual(["98.7", "1492"]);
    expect(madeUp("The 4.25% rate and 500 jobs", facts, "500 jobs added")).toEqual([]);
  });
  it("asks again when a number is made up, then gives up", async () => {
    const once = fake({ ...good, lead: "Pay rose 98.7%." }, good);
    expect(await checkStory("Pay hits a record", data(), once.client)).toMatchObject({ covered: true, take: { verdict: "but", signal: "jobs" } });
    expect(once.calls[1].messages[0].content).toContain("98.7");
    const twice = fake({ ...good, lead: "Pay rose 98.7%." }, { ...good, lead: "Pay rose 98.7%." });
    await expect(checkStory("Pay hits a record", data(), twice.client)).rejects.toThrow("aren't in the data");
  });
  it("says so when the data can't answer", async () => {
    const { client } = fake({ ...good, covered: false, lead: "That needs trade data." });
    expect(await checkStory("Exports are up", data(), client)).toEqual({ covered: false, why: "That needs trade data." });
  });
});
