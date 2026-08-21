// ROIC.ai-specific transcript fetching. This is the ONLY file in the project
// that knows ROIC's URL shape, auth method, and response fields. To switch to
// a different transcript provider later, write a new file that exports a
// fetchLatestTranscript(ticker) function with the same shape, and change the
// import in api/scan-tickers.js — nothing else needs to change.
//
// Auth note: ROIC's general docs advertise `Authorization: Bearer` as the
// recommended method, but this specific /v2/.../latest/{id} endpoint does not
// accept it — it silently 401s exactly as if no auth were sent at all.
// Confirmed by direct testing (2026-08-10): the same key gets a 200 on this
// endpoint via `?apikey=` and on unrelated /v3.0.0 endpoints via Bearer, so
// this is an endpoint-specific quirk, not a key or header-format problem in
// general. Use the query param here unless ROIC changes this endpoint.

const ROIC_BASE_URL = "https://api.roic.ai/v2/company/earnings-calls/latest";

export class TranscriptNotFoundError extends Error {
  constructor(ticker) {
    super(`No transcript found for ${ticker}`);
    this.name = "TranscriptNotFoundError";
    this.ticker = ticker;
  }
}

export async function fetchLatestTranscript(ticker) {
  if (!process.env.ROIC_API_KEY) {
    throw new Error("Server is missing ROIC_API_KEY. Set it in Vercel project settings.");
  }

  const url = `${ROIC_BASE_URL}/${encodeURIComponent(ticker)}?apikey=${encodeURIComponent(process.env.ROIC_API_KEY)}`;

  let res;
  try {
    res = await fetch(url);
  } catch (err) {
    throw new Error(`ROIC request failed: ${err.message}`);
  }

  if (res.status === 404) {
    throw new TranscriptNotFoundError(ticker);
  }

  if (!res.ok) {
    let detail = "";
    try {
      const body = await res.json();
      detail = body?.message || body?.error || "";
    } catch {
      // response wasn't JSON — ignore, we still have res.status
    }
    throw new Error(`ROIC request failed (${res.status})${detail ? `: ${detail}` : ""}`);
  }

  const data = await res.json();
  const transcript = data?.content;

  if (!transcript || !String(transcript).trim()) {
    throw new TranscriptNotFoundError(ticker);
  }

  return {
    transcript,
    meta: {
      symbol: data.symbol || ticker,
      year: data.year ?? null,
      quarter: data.quarter ?? null,
      date: data.date ?? null,
    },
  };
}
