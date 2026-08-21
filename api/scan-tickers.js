// Batch endpoint for "ticker list" mode. For each ticker: fetch its latest
// earnings call transcript from the data provider, then score it against the
// theme with the same Claude logic the single-transcript endpoint uses.
// Each ticker is handled independently so one bad ticker (no transcript,
// provider error) can't take down the rest of the scan.

import { scoreTranscript } from "./lib/scoreTranscript.js";
import { fetchLatestTranscript, TranscriptNotFoundError } from "./lib/providers/roic.js";

const MAX_TICKERS = 15;

// Cap on simultaneous ticker pipelines (fetch + score) in flight. Keeps us
// under the data provider's rate limit (ROIC's free tier is 5 req/min) and
// avoids hammering the Anthropic API with 15 parallel calls at once. If you
// see 429s from ROIC, lower this to 1-2.
const MAX_CONCURRENT = 3;

function normalizeTickers(raw) {
  const list = Array.isArray(raw) ? raw : String(raw || "").split(/[,\s]+/);
  return [...new Set(list.map((t) => String(t).trim().toUpperCase()).filter(Boolean))];
}

async function runWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let next = 0;

  async function runOne() {
    while (next < items.length) {
      const i = next++;
      results[i] = await worker(items[i]);
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, runOne));
  return results;
}

async function scoreOneTicker(ticker, theme) {
  let transcript, meta;
  try {
    ({ transcript, meta } = await fetchLatestTranscript(ticker));
  } catch (err) {
    if (err instanceof TranscriptNotFoundError) {
      return { ticker, status: "no_transcript" };
    }
    return { ticker, status: "error", error: err.message || "Failed to fetch transcript" };
  }

  try {
    const scored = await scoreTranscript({ transcript, theme });
    return { ticker, status: "ok", callMeta: meta, ...scored };
  } catch (err) {
    return { ticker, status: "error", error: err.message || "Failed to score transcript" };
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { tickers: rawTickers, theme } = req.body || {};
  const tickers = normalizeTickers(rawTickers);

  if (!tickers.length || !theme) {
    return res.status(400).json({ error: "At least one ticker and a theme are required." });
  }
  if (tickers.length > MAX_TICKERS) {
    return res.status(413).json({ error: `Too many tickers. Limit is ${MAX_TICKERS} per scan.` });
  }

  const results = await runWithConcurrency(tickers, MAX_CONCURRENT, (ticker) =>
    scoreOneTicker(ticker, theme)
  );

  results.sort((a, b) => {
    const aOk = a.status === "ok";
    const bOk = b.status === "ok";
    if (aOk && bOk) return (b.score ?? 0) - (a.score ?? 0);
    if (aOk) return -1;
    if (bOk) return 1;
    return 0;
  });

  return res.status(200).json({ theme, results });
}
