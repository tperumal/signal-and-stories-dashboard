"use client";

import { useRouter } from "next/navigation";
import { STORY_KEY } from "@/lib/story-key";

export function CheckBox() {
  const router = useRouter();
  return (
    <form
      className="check"
      onSubmit={(e) => {
        e.preventDefault();
        const story = String(new FormData(e.currentTarget).get("story")).trim();
        if (!story) return;
        // Handed over in the tab, not in the address, so opening a link can never run a check.
        sessionStorage.setItem(STORY_KEY, story);
        router.push("/check");
      }}
    >
      <label htmlFor="story">Check a story</label>
      <div className="check-row">
        <input id="story" name="story" placeholder="Paste a headline" maxLength={1500} autoComplete="off" />
        <button>Check</button>
      </div>
    </form>
  );
}
