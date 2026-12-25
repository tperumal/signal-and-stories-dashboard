# Signal & Stories

Todd's app for learning to read economic indicators and testing news stories that leave things out. The README covers setup.

- **Two halves:** Signals teach a number. Stories test a headline. Keep new features inside one of them.
- **Verdicts:** "Holds up", "True, but", "Doesn't hold up". Judge the claim, never the outlet or a party.
- **Numbers are never typed into copy.** They come from `lib/facts.ts`, so every sentence has to stay true when the data changes. Add a test for each verdict a story can reach.
- **The AI never supplies a number.** `lib/check.ts` gives it a fact sheet and rejects any answer with a number that isn't there. Keep that check.
- **Compare like with like.** Compare the same month a year apart, and pay with prices over the same twelve months. October 2025 has no CPI: show the gap.
- **Data rights:** no FRED series whose notes say "Copyright". Keep the FRED notice in the footer.
- **Checking a story is invite only** (`lib/access.ts`). If the settings are missing, nobody gets in. Reading is open to everyone.
- **The look:** bold color tiles, Archivo, big type. One stylesheet at `app/globals.css`, no CSS framework. It's a sibling of FRAN and Basic Acts.
- Plain, short sentences for someone who never studied economics.
- Before a pull request: `npm test`, `npm run lint`, `npm run build`.

The README lists files left over from the first version. Don't build on them.
