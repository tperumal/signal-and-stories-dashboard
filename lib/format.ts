export const percent = (n: number) => `${n.toFixed(1)}%`;
// For sentences that already say "up" or "down".
export const size = (n: number) => percent(Math.abs(n));
export const upDown = (n: number) => (Math.abs(n) < 0.05 ? "unchanged" : `${n > 0 ? "up" : "down"} ${size(n)}`);
export const dollars = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });
export const people = (n: number) => Math.round(n).toLocaleString("en-US");
// FRED counts payrolls in thousands.
export const jobs = (n: number) => `${n < 0 ? "−" : "+"}${people(Math.abs(n) * 1000)}`;
export const jobCount = (n: number) => people(Math.abs(n) * 1000);
export const signed = (n: number) => `${n < 0 ? "−" : "+"}${size(n)}`;
export const rate = (n: number) => `${n.toFixed(2)}%`;
// FRED reports sales in millions.
export const billions = (n: number) => `$${Math.round(n / 1000).toLocaleString("en-US")} billion`;
export const shortBillions = (n: number) => `$${Math.round(n / 1000)}B`;

const utc = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });
export const month = (date: string) => utc(date, { month: "long" });
export const monthYear = (date: string) => utc(date, { month: "short", year: "numeric" });
export const day = (date: string) => utc(date, { month: "short", day: "numeric", year: "numeric" });
export const shortMonth = (date: string) => utc(date, { month: "short" });
export const longDay = (date: string) => utc(date, { weekday: "long", month: "long", day: "numeric" });
export const quarter = (date: string) => `Q${Math.floor((Number(date.slice(5, 7)) - 1) / 3) + 1} ${date.slice(0, 4)}`;

// Charts run in the browser, and a server page can't hand them a function, so they take a name.
export const units = { percent, rate, dollars, billions, people, jobs } as const;
export const axis = {
  percent: (n: number) => `${+n.toFixed(1)}%`,
  dollars: (n: number) => `$${+n.toFixed(2)}`,
  rate: (n: number) => `${+n.toFixed(2)}%`,
  people: (n: number) => `${Math.round(n / 1000)}K`,
  jobs: (n: number) => (n === 0 ? "0" : `${n < 0 ? "−" : "+"}${Math.abs(n)}K`),
  billions: shortBillions,
} as const;
export type Unit = keyof typeof units;
