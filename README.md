# Thematic Exposure Scanner

Paste an earnings call transcript, name a theme (GLP-1 exposure, AI capex, tariff risk), and get a scored, evidence-backed analyst read.

**Architecture:** Vite + React frontend, with a Vercel serverless function at `api/analyze.js` acting as the backend relay. The Anthropic API key exists only as a server-side environment variable. The browser never sees it, and neither does anyone reading your bundle.

## Run locally

The frontend alone (`npm run dev`) won't run the analysis, because `/api/analyze` only exists when Vercel's runtime is serving it. Use the Vercel CLI, which runs both together:

```bash
npm install
npm install -g vercel
vercel dev
```

First run will ask you to log in and link the project. Then create a file called `.env.local` in the project root:

```
ANTHROPIC_API_KEY=sk-ant-your-key-here
```

`vercel dev` picks it up automatically. Open http://localhost:3000. The `.gitignore` already excludes `.env.local`, so the key never gets committed.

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
