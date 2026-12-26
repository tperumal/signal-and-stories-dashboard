import Link from "next/link";
import { schedule } from "@/lib/calendar";
import { longDay, shortMonth } from "@/lib/format";
import { getData } from "@/lib/fred";
import { getSignals } from "@/lib/signals";

export const revalidate = 3600;

export default async function Home() {
  const data = await getData();
  const signals = Object.fromEntries(getSignals(data).map((s) => [s.id, s]));
  const { out, next, big } = schedule(data);
  return (
    <main>
      <header className="wide intro">
        <p className="brand">Signal &amp; Stories</p>
        <h1>What came out this week, and what’s next</h1>
      </header>
      {big && (
        <Link href={`/signals/${big.id}`} className="hero">
          <span className="wide">
            <span className="lime">{big.status === "late" ? "Running late" : `Next big one: ${longDay(big.date)}`}</span>
            <strong>{big.id === "growth" || big.id === "prices" ? signals[big.id].name : signals[big.id].title.replace("the", "The")}</strong>
            <span className="hook">{signals[big.id].hook}</span>
            <span className="button">Get ready in 2 minutes</span>
          </span>
        </Link>
      )}
      <div className="wide lists">
        <section>
          <h2>Just out</h2>
          <ul>
            {out.map(({ id }) => (
              <li key={id}>
                <Link href={`/signals/${id}`} className="out">
                  <strong>{signals[id].name}</strong>
                  <span className="value">{signals[id].value}</span>
                  <span className="soft">{signals[id].when}</span>
                  <span className="line">{signals[id].short}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2>Coming up</h2>
          <ul>
            {next.map(({ id, date, status }) => (
              <li key={id}>
                <Link href={`/signals/${id}`} className="next">
                  <time dateTime={date}>
                    <span className="value">{Number(date.slice(8))}</span>
                    <span className="soft">{shortMonth(date)}</span>
                  </time>
                  <span>
                    <strong>{signals[id].name}</strong>
                    <span className="line">{status === "ahead" ? signals[id].question : status === "due" ? "Due any time now." : "It was due this day, but it isn’t out yet."}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
