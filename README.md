# Thematic Exposure Scanner

Paste an earnings call transcript, name a theme (GLP-1 exposure, AI capex, tariff risk), and get a scored, evidence-backed analyst read. Also supports scanning a list of up to 15 tickers at once, ranked by exposure.

**Architecture:** Vite + React frontend, with Vercel serverless functions acting as the backend:
- `api/analyze.js` — single-transcript mode. Thin request handler around `api/lib/scoreTranscript.js`.
- `api/scan-tickers.js` — ticker-list mode. For each ticker: fetches its latest earnings call transcript via `api/lib/providers/roic.js`, then scores it with the same `scoreTranscript.js` logic, and returns a ranked list.
- `api/lib/scoreTranscript.js` — the Claude call + analysis prompt, shared by both endpoints.
- `api/lib/providers/roic.js` — all ROIC.ai-specific fetching logic, isolated in one file. To switch transcript providers later, write a new file exporting the same `fetchLatestTranscript(ticker)` shape and swap the import in `scan-tickers.js`.

Both the Anthropic API key and the ROIC API key exist only as server-side environment variables. The browser never sees either one, and neither does anyone reading your bundle.

## Run locally

The frontend alone (`npm run dev`) won't run the analysis, because `/api/analyze` and `/api/scan-tickers` only exist when Vercel's runtime is serving them. Use the Vercel CLI, which runs both together:

```bash
npm install
npm install -g vercel
vercel dev
```

First run will ask you to log in and link the project. Then create a file called `.env.local` in the project root:

```
ANTHROPIC_API_KEY=sk-ant-your-key-here
ROIC_API_KEY=your-roic-api-key-here
```

`vercel dev` picks it up automatically. Open http://localhost:3000. The `.gitignore` already excludes `.env.local`, so the keys never get committed. `ROIC_API_KEY` is only needed for ticker-list mode — single-transcript mode works without it.

### Ticker-list mode notes

- Limited to 15 tickers per scan (`MAX_TICKERS` in `api/scan-tickers.js`).
- Tickers are processed with a concurrency cap of 3 at a time (`MAX_CONCURRENT` in the same file), to stay under ROIC's rate limit (5 req/min on their free tier) and avoid firing 15 parallel Claude calls at once. If you're on ROIC's free tier and see errors mentioning rate limits, lower this to 1 or 2.
- A full 15-ticker scan can take a minute or two, so `vercel.json` sets `maxDuration: 300` for `api/scan-tickers.js`. **This requires either the Pro plan, or the Hobby plan with Fluid Compute enabled** — on Hobby without Fluid Compute, functions cap at 60s and long scans will fail with a 504. Check Project Settings → Functions in the Vercel dashboard if you hit that.
- The exact ROIC endpoint used (`api/lib/providers/roic.js`) was set from their published docs but their docs page showed more than one endpoint pattern — worth a quick check against your ROIC account's own API docs before your first real scan, in case it's changed.

## Deploy (about 15 minutes total)

1. **Push to GitHub.** Create a new repo, then from the project folder:
   ```bash
   git init
   git add .
   git commit -m "Thematic Exposure Scanner v1"
   git remote add origin https://github.com/YOUR_USERNAME/thematic-scanner.git
   git push -u origin main
   ```
2. **Import to Vercel.** Go to vercel.com → Add New → Project → import the repo. Vercel auto-detects Vite. Before deploying, open Environment Variables and add `ANTHROPIC_API_KEY` with your key.
3. **Deploy.** You get a live URL like `thematic-scanner.vercel.app` immediately. Test it end to end with the sample transcript.
4. **Custom domain.** Buy the domain (see below), then in Vercel: Project → Settings → Domains → add your domain. Vercel shows you exactly which DNS records to set at your registrar (usually one A record and one CNAME). SSL is automatic. Propagation is usually minutes, occasionally a few hours.

## Buying the domain

Use **Porkbun** or **Cloudflare Registrar** — both sell at near-cost (roughly $10–12/yr for .com, no renewal markup, free WHOIS privacy). Avoid GoDaddy.

## Cost reality

- Vercel free tier: fine for a demo/portfolio tool with modest traffic
- Domain: ~$10–12/yr
- Anthropic API: you pay per scan. Each scan is one Sonnet call. Fine for demos; if you ever share the link publicly, add rate limiting to `api/analyze.js` so a stranger can't drain your credits.

## Where the pieces live

```
api/analyze.js    ← serverless relay + the analysis prompt (server-side, protected)
src/App.jsx       ← the entire UI
src/index.css     ← design system
```
