import Link from "next/link";
import { CheckBox } from "@/components/check-box";
import { VerdictPill } from "@/components/story-view";
import { getData } from "@/lib/fred";
import { getSignals } from "@/lib/signals";
import { getStories, VERDICTS } from "@/lib/stories";

export const revalidate = 3600;

export default async function Home() {
  const data = await getData();
  const [top, ...rest] = getStories(data);
  return (
    <main className="home">
      <p className="brand">Signal &amp; Stories</p>
      <Link href={`/stories/${top.id}`} className="hero">
        <h1>{top.headline}</h1>
        <span className="hero-foot">
          <span>
            <strong>{VERDICTS[top.verdict]}</strong>
            {top.short}
          </span>
          <span className="button yellow">See why</span>
        </span>
      </Link>
      <CheckBox />
      <section className="signals">
        <h2>Learn the signals</h2>
        <ul className="tiles">
          {getSignals(data).map((s) => (
            <li key={s.id}>
              <Link href={`/signals/${s.id}`} className={`tile ${s.color}`}>
                <span className="tile-name">{s.name}</span>
                <span>
                  <span className="tile-value">{s.tileValue ?? s.value}</span>
                  <span className="tile-note">{s.tile}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="stories">
        <h2>Headlines you’ll hear</h2>
        <p className="soft">Each one is checked against the latest numbers.</p>
        <ul className="rows">
          {rest.map((s) => (
            <li key={s.id}>
              <Link href={`/stories/${s.id}`} className="row">
                <span className="row-top">
                  <strong>{s.headline}</strong>
                  <VerdictPill verdict={s.verdict} />
                </span>
                <span>{s.short}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
