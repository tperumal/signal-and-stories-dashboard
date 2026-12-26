// Every number in the app comes from these FRED series. They are all published by
// US government agencies. Don't add a series whose FRED notes say "Copyright"
// (Freddie Mac mortgage rates, Michigan sentiment, existing home sales): showing
// those in public needs the owner's permission.
export const SERIES = {
  payrolls: { fred: "PAYEMS", name: "People on payrolls, in thousands" },
  unemployment: { fred: "UNRATE", name: "Unemployment rate" },
  participation: { fred: "CIVPART", name: "Share of adults working or looking for work" },
  pay: { fred: "CES0500000003", name: "Average hourly pay" },
  claims: { fred: "ICSA", name: "People who filed for unemployment that week" },
  cpi: { fred: "CPIAUCSL", name: "Consumer prices" },
  pce: { fred: "PCEPI", name: "Consumer prices, the Fed's measure (PCE)" },
  gas: { fred: "GASREGW", name: "Regular gas, per gallon" },
  spending: { fred: "RSAFS", name: "Retail and restaurant sales, in millions a month" },
  gdp: { fred: "A191RL1Q225SBEA", name: "Economic growth (real GDP), yearly pace" },
  rateLow: { fred: "DFEDTARL", name: "The Fed's rate, bottom of the range" },
  rateHigh: { fred: "DFEDTARU", name: "The Fed's rate, top of the range" },
} as const;

export type SeriesKey = keyof typeof SERIES;
export type Point = { date: string; value: number };
export type Data = Record<SeriesKey, Point[]>;
