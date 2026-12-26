import type { Metadata } from "next";
import { Back } from "@/components/back";

export const metadata: Metadata = { title: "About the data and privacy" };

export default function About() {
  return (
    <main className="narrow body prose">
      <Back />
      <h1 className="title">About the data and privacy</h1>
      <h2>Where the numbers come from</h2>
      <p>
        Every number comes from <a href="https://fred.stlouisfed.org/">FRED</a>, the Federal Reserve Bank of St. Louis’s database. The original
        sources are the Bureau of Labor Statistics, the Bureau of Economic Analysis, the Labor Department, the Census Bureau, the Energy
        Information Administration and the Federal Reserve. Release dates come from their published calendars and can change. The app looks for new numbers every hour.
      </p>
      <p>This product uses the FRED® API but is not endorsed or certified by the Federal Reserve Bank of St. Louis.</p>
      <h2>How stories are checked</h2>
      <p>
        The tested headlines are common ones, not quotes from an outlet. Their verdicts are worked out from the data with fixed rules. When
        you check your own story, AI writes the answer, using only numbers taken from the data. It can still get things wrong.
      </p>
      <h2>Privacy</h2>
      <p>
        You can read everything without an account, and there are no ads or trackers. If you sign in, Firebase stores your email address. A story
        you check is sent to Anthropic, which runs the AI. This app doesn’t save it.
      </p>
      <h2>Terms</h2>
      <p>
        By using this app you agree to the <a href="https://fred.stlouisfed.org/docs/api/terms_of_use.html">FRED® API Terms of Use</a>. Nothing here
        is financial advice.
      </p>
    </main>
  );
}
