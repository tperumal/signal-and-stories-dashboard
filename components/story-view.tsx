import Link from "next/link";
import { VERDICTS, type Take, type Verdict } from "@/lib/stories";
import { Back } from "./back";
import { Chart } from "./chart";

export function VerdictPill({ verdict }: { verdict: Verdict }) {
  return <span className={`pill ${verdict}`}>{VERDICTS[verdict]}</span>;
}

export function StoryView({ take }: { take: Take }) {
  return (
    <>
      <header className="top blue">
        <div className="narrow">
          <Back />
          <h1 className={take.headline.length > 90 ? "long" : undefined}>{take.headline}</h1>
          <div className={`answer ${take.verdict}`}>
            <strong>{VERDICTS[take.verdict]}</strong>
            <p>{take.lead}</p>
          </div>
        </div>
      </header>
      <main className="narrow body">
        <Chart spec={take.chart} />
        <div className="steps">
          <section className="step">
            <h2>What’s true</h2>
            <p>{take.isTrue}</p>
          </section>
          <section className="step">
            <h2>What’s missing</h2>
            <p>{take.missing}</p>
          </section>
          <section className="step">
            <h2>The trick to spot</h2>
            <p>{take.trick}</p>
          </section>
          <section className="step green">
            <h2>Next time you read “{take.ask.when}”</h2>
            <p>{take.ask.what}</p>
          </section>
        </div>
        <Link href={`/signals/${take.signal}`} className="button wide">
          Learn to read this number
        </Link>
      </main>
    </>
  );
}
