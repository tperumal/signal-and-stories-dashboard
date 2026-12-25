// Every number in the app comes from these FRED series. They are all published by
// US government agencies. Don't add a series whose FRED notes say "Copyright"
// (Freddie Mac mortgage rates, Michigan sentiment, existing home sales): showing
// those in public needs the owner's permission.
export const SERIES = {
  cpi: { fred: "CPIAUCSL", name: "Consumer prices" },
  pay: { fred: "CES0500000003", name: "Average hourly pay" },
  unemployment: { fred: "UNRATE", name: "Unemployment rate" },
  participation: { fred: "CIVPART", name: "Share of adults working or looking for work" },
  gas: { fred: "GASREGW", name: "Regular gas, per gallon" },
  homes: { fred: "MSPUS", name: "Median price of new houses sold" },
  spending: { fred: "RSAFS", name: "Retail and restaurant sales, in millions a month" },
} as const;

export type SeriesKey = keyof typeof SERIES;
export type Point = { date: string; value: number };
export type Data = Record<SeriesKey, Point[]>;
