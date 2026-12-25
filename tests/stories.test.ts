import { describe, expect, it } from "vitest";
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
  homes: [
    { date: "2025-07-01", value: 410100 },
    { date: "2026-07-01", value: 393300 },
  ],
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

describe("checking a story", () => {
  const good = { covered: true, verdict: "but", lead: "Prices rose faster.", isTrue: "Pay is a record.", missing: "Prices.", trick: "Records are common.", phrase: "record high", ask: "Ask about inflation.", signal: "pay" };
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
    expect(madeUp("The $393,300 price and 500 jobs", facts, "500 jobs added")).toEqual([]);
  });
  it("asks again when a number is made up, then gives up", async () => {
    const once = fake({ ...good, lead: "Pay rose 98.7%." }, good);
    expect(await checkStory("Pay hits a record", data(), once.client)).toMatchObject({ covered: true, take: { verdict: "but", signal: "pay" } });
    expect(once.calls[1].messages[0].content).toContain("98.7");
    const twice = fake({ ...good, lead: "Pay rose 98.7%." }, { ...good, lead: "Pay rose 98.7%." });
    await expect(checkStory("Pay hits a record", data(), twice.client)).rejects.toThrow("aren't in the data");
  });
  it("says so when the data can't answer", async () => {
    const { client } = fake({ ...good, covered: false, lead: "That needs trade data." });
    expect(await checkStory("Exports are up", data(), client)).toEqual({ covered: false, why: "That needs trade data." });
  });
});
