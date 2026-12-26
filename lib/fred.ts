import "server-only";
import { SERIES, type Data, type Point, type SeriesKey } from "./series";

const START = "2015-01-01";
const HOUR = 3600;
const AGENT = "economic-data-reader/1.0"; // The download refuses Node's default name.
const KEYS = Object.keys(SERIES) as SeriesKey[];

// FRED turns requests away when it's busy or when many arrive at once.
async function get(url: string, name: string): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: { "User-Agent": AGENT }, next: { revalidate: HOUR } });
    if (res.ok) return res;
    if (attempt === 4 || (res.status !== 429 && res.status < 500)) throw new Error(`FRED ${name}: ${res.status}`);
    await new Promise((done) => setTimeout(done, 500 * 2 ** attempt * (1 + Math.random())));
  }
}

// Months that were never published come through as "." or blank. Leave them out.
function clean(rows: [string, string][]): Point[] {
  const points = rows
    .filter(([date, v]) => date >= START && v !== "" && v !== "." && Number.isFinite(Number(v)))
    .map(([date, v]) => ({ date, value: Number(v) }));
  if (points.length < 2) throw new Error("FRED sent an empty series");
  return points;
}

async function fromApi(key: string): Promise<Data> {
  const all = await Promise.all(
    KEYS.map(async (k) => {
      const params = new URLSearchParams({ series_id: SERIES[k].fred, api_key: key, file_type: "json", observation_start: START });
      const res = await get(`https://api.stlouisfed.org/fred/series/observations?${params}`, SERIES[k].fred);
      const json: { observations: { date: string; value: string }[] } = await res.json();
      return [k, clean(json.observations.map((o) => [o.date, o.value]))] as const;
    }),
  );
  return Object.fromEntries(all) as Data;
}

// FRED's public download needs no key, so previews and local runs work without setup.
// Series that come out equally often can share one request.
const FILES: SeriesKey[][] = [
  ["payrolls", "unemployment", "participation", "pay", "cpi", "pce", "spending"],
  ["claims"],
  ["gas"],
  ["gdp"],
  ["rateLow", "rateHigh"],
];

async function fromDownload(): Promise<Data> {
  const data: Partial<Data> = {};
  for (const keys of FILES) {
    const ids = keys.map((k) => SERIES[k].fred).join(",");
    const res = await get(`https://fred.stlouisfed.org/graph/fredgraph.csv?id=${ids}&cosd=${START}`, ids);
    const rows = (await res.text()).trim().split(/\r?\n/).map((r) => r.split(","));
    const header = rows.shift()!;
    for (const k of keys) {
      const column = header.indexOf(SERIES[k].fred);
      if (column < 0) throw new Error(`FRED left out ${SERIES[k].fred}`);
      data[k] = clean(rows.map((r) => [r[0], r[column]]));
    }
  }
  return data as Data;
}

export async function getData(): Promise<Data> {
  const key = process.env.FRED_API_KEY;
  if (key) {
    try {
      return await fromApi(key);
    } catch (error) {
      console.error("Using FRED's public download instead:", (error as Error).message);
    }
  }
  return fromDownload();
}
