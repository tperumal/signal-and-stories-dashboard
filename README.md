# Signal & Stories

Learn to read the economy's numbers, and check the headlines against them. Live at [signalandstories.dev](https://signalandstories.dev).

- **Signals:** six numbers worth knowing (prices, pay, jobs, gas, new houses, spending). Each page says what the number measures, how to read it and what it hides.
- **Headlines you'll hear:** six common headlines, each with a verdict worked out from the latest data with fixed rules. No AI.
- **Check a story:** paste a headline and Claude tests it against the same data. Invite only, because each check costs money.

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

These files aren't used anymore and can be deleted: `app/(dashboard)`, `app/(auth)/signup`, `app/api/fred`, `app/api/*summary`, `components/layout`, `components/ui`, `components/auth/signup-form.tsx`, `lib/claude-client.ts`, `lib/formatters.ts`, `lib/fred-client.ts`, `lib/indicators.ts`, `lib/use-auth-fetch.ts`, `lib/verify-auth.ts`, `postcss.config.mjs`, and the `chart.js`, `tailwindcss` and `@tailwindcss/postcss` packages.
