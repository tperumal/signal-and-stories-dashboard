import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Back } from "@/components/back";
import { Chart } from "@/components/chart";
import { VerdictPill } from "@/components/story-view";
import { schedule } from "@/lib/calendar";
import { SIGNAL_IDS } from "@/lib/charts";
import { longDay } from "@/lib/format";
import { getData } from "@/lib/fred";
import { getSignals, type Step } from "@/lib/signals";
import { getStories } from "@/lib/stories";

export const revalidate = 3600;
export const dynamicParams = false;
export const generateStaticParams = () => SIGNAL_IDS.map((id) => ({ id }));

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const signal = getSignals(await getData()).find((s) => s.id === id);
  return { title: signal && `How to read ${signal.title}`, description: signal?.measures };
}

function StepRow({ step, n }: { step: Step; n: number }) {
  return (
    <li>
      <div className="step-top">
        <h2>
          {n}. {step.name}
        </h2>
        <span className="value">{step.value}</span>
      </div>
      <p>{step.text}</p>
    </li>
  );
}

export default async function SignalPage({ params }: Props) {
  const { id } = await params;
  const data = await getData();
  const signal = getSignals(data).find((s) => s.id === id);
  if (!signal) notFound();
  const next = schedule(data).next.find((r) => r.id === id);
  const stories = getStories(data).filter((s) => s.signal === id);
  const [first, ...rest] = signal.steps;
  return (
    <>
      <header className="top">
        <div className="narrow">
          <Back />
          <h1>How to read {signal.title}</h1>
          <p>{signal.measures}</p>
          <p className="lime">{next ? `${next.status === "ahead" ? "Next" : "Due"}: ${longDay(next.date)}` : signal.often}</p>
        </div>
      </header>
      <main>
        <div className="narrow guide">
          <p>Look at three numbers, in this order.</p>
          <ol>
            <StepRow step={first} n={1} />
          </ol>
          <Chart spec={signal.chart} />
          <ol start={2}>
            {rest.map((step, i) => (
              <StepRow key={step.name} step={step} n={i + 2} />
            ))}
          </ol>
        </div>
        <section className="trap">
          <div className="narrow">
            <h2>The headline trap</h2>
            <p>{signal.trap}</p>
          </div>
        </section>
        {stories.length > 0 && (
          <section className="narrow tests">
            <h2>Headlines, tested</h2>
            <ul>
              {stories.map((s) => (
                <li key={s.id}>
                  <Link href={`/stories/${s.id}`} className="test">
                    <strong>{s.headline}</strong>
                    <VerdictPill verdict={s.verdict} />
                    <span className="line">{s.short}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <p className="narrow soft often">Comes out: {signal.often[0].toLowerCase() + signal.often.slice(1)}.</p>
      </main>
    </>
  );
}
