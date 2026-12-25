import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Back } from "@/components/back";
import { Chart } from "@/components/chart";
import { VerdictPill } from "@/components/story-view";
import { SIGNAL_IDS } from "@/lib/charts";
import { getData } from "@/lib/fred";
import { getSignals } from "@/lib/signals";
import { getStories } from "@/lib/stories";

export const revalidate = 3600;
export const dynamicParams = false;
export const generateStaticParams = () => SIGNAL_IDS.map((id) => ({ id }));

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const signal = getSignals(await getData()).find((s) => s.id === id);
  return { title: signal && `How to read ${signal.name.toLowerCase()}`, description: signal?.measures };
}

export default async function SignalPage({ params }: Props) {
  const { id } = await params;
  const data = await getData();
  const signals = getSignals(data);
  const signal = signals.find((s) => s.id === id);
  if (!signal) notFound();
  const pair = signals.find((s) => s.id === signal.pair.id)!;
  const stories = getStories(data).filter((s) => s.signal === id);
  return (
    <>
      <header className={`top ${signal.color}`}>
        <div className="narrow">
          <Back />
          <h1>{signal.name}</h1>
          <p className="big">{signal.value}</p>
          <p>
            {signal.tile[0].toUpperCase() + signal.tile.slice(1)}. {signal.date}.
          </p>
        </div>
      </header>
      <main className="narrow body">
        <Chart spec={signal.chart} />
        <div className="steps">
          <section className="step">
            <h2>What it measures</h2>
            <p>{signal.measures}</p>
          </section>
          <section className="step">
            <h2>How to read it</h2>
            <p>{signal.read}</p>
          </section>
          <section className="step">
            <h2>What it hides</h2>
            <p>{signal.hides}</p>
          </section>
          <Link href={`/signals/${pair.id}`} className={`step ${pair.color}`}>
            <h2>Read it next to {pair.name.toLowerCase()}</h2>
            <p>{signal.pair.why}</p>
          </Link>
        </div>
        <section>
          <h2>Headlines about it</h2>
          <ul className="rows">
            {stories.map((s) => (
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
        <p className="soft">A new number comes out {signal.comesOut.toLowerCase()}.</p>
      </main>
    </>
  );
}
