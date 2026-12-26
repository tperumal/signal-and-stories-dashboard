# Signal & Stories

See which economic numbers came out this week and what's next, and learn to read them before the headlines do it for you. Live at [signalandstories.dev](https://signalandstories.dev).

- **This week:** the home page lists what just came out, what's coming up, and the next big report.
- **Reading guides:** eight reports (jobs, jobless claims, inflation, the Fed's inflation number, gas, retail sales, the Fed's rate, GDP). Each has three numbers to look at in order, a chart, and the trap to watch for in headlines.
- **Headlines, tested:** five common headlines, each with a verdict worked out from the latest data with fixed rules. No AI.
- **Check a story:** paste a headline and Claude tests it against the same data. Invite only, because each check costs money.

## Every December

Add the next year's release dates to `lib/calendar.ts`. The comment at the top says where to find them. Without them, reports drop off "Coming up".

## Run it

```bash
npm install
npm run dev
```

It works with no keys: without `FRED_API_KEY` it reads FRED's public download. Checking a story needs the rest.

| Variable | What it's for |
| --- | --- |
| `FRED_API_KEY` | Economic data |
| `ANTHROPIC_API_KEY` | Checking a story |
| `ALLOWED_EMAILS` | Who can check stories, separated by commas. Empty means nobody. Only list emails that already have an account. |
| `NEXT_PUBLIC_FIREBASE_*`, `FIREBASE_*` | Sign-in |

## Left over from the first version

These files aren't used anymore and can be deleted: `app/(dashboard)`, `app/(auth)/signup`, `app/api/fred`, `app/api/*summary`, `components/check-box.tsx`, `components/layout`, `components/ui`, `components/auth/signup-form.tsx`, `lib/claude-client.ts`, `lib/formatters.ts`, `lib/fred-client.ts`, `lib/indicators.ts`, `lib/use-auth-fetch.ts`, `lib/verify-auth.ts`, `postcss.config.mjs`, and the `chart.js`, `tailwindcss` and `@tailwindcss/postcss` packages.
