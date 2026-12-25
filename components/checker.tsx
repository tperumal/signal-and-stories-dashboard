"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import type { CheckResult } from "@/lib/check";
import { STORY_KEY } from "@/lib/story-key";
import { Back } from "./back";
import { StoryView } from "./story-view";

export function Checker() {
  const { user, loading, getIdToken, signOut } = useAuth();
  const [story, setStory] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<CheckResult | null>(null);
  const started = useRef(false);

  const check = useCallback(
    async (text: string) => {
      setBusy(true);
      setError("");
      setResult(null);
      try {
        const res = await fetch("/api/check", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${await getIdToken()}` },
          body: JSON.stringify({ story: text }),
        });
        const json = await res.json();
        if (res.ok) setResult(json);
        else setError(json.error);
      } catch {
        setError("Couldn’t connect. Check your signal and try again.");
      }
      setBusy(false);
    },
    [getIdToken],
  );

  // Pick up the headline typed on the home page. Signed out, it waits until after sign-in.
  useEffect(() => {
    if (loading || started.current) return;
    started.current = true;
    const waiting = sessionStorage.getItem(STORY_KEY);
    if (!waiting) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage only exists in the browser
    setStory(waiting);
    if (!user) return;
    sessionStorage.removeItem(STORY_KEY);
    void check(waiting);
  }, [loading, user, check]);

  const form = (
    <form
      className="check"
      onSubmit={(e) => {
        e.preventDefault();
        if (story.trim() && !busy) void check(story.trim());
      }}
    >
      <label htmlFor="story">{result ? "Check another story" : "Paste a headline or a paragraph"}</label>
      <textarea id="story" rows={3} maxLength={1500} value={story} onChange={(e) => setStory(e.target.value)} />
      <button className="button wide" disabled={busy || !story.trim()}>
        {busy ? "Checking the numbers…" : "Check"}
      </button>
    </form>
  );

  if (result?.covered) {
    return (
      <>
        <StoryView take={result.take} />
        <div className="narrow body">
          <p className="soft">Written by AI from the latest official numbers. It can still misread a story.</p>
          {form}
        </div>
      </>
    );
  }

  return (
    <main className="narrow body">
      <Back />
      <h1 className="title">Check a story</h1>
      {loading ? (
        <p>One second…</p>
      ) : user ? (
        <>
          {form}
          <div aria-live="polite">
            {error && <p className="step">{error}</p>}
            {result && !result.covered && (
              <section className="step">
                <h2>I can’t check that one yet</h2>
                <p>{result.why}</p>
              </section>
            )}
          </div>
          <button className="quiet" onClick={() => void signOut()}>
            Sign out
          </button>
        </>
      ) : (
        <>
          <p>Checking your own headlines is invite only for now. Everything else is open.</p>
          <Link href="/login" className="button wide">
            Sign in
          </Link>
        </>
      )}
    </main>
  );
}
