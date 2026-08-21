// Vercel serverless function — the backend relay for single-transcript mode.
// Request validation lives here; the actual Claude call lives in
// lib/scoreTranscript.js, shared with the ticker-list batch endpoint.

import { scoreTranscript } from "./lib/scoreTranscript.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { transcript, theme } = req.body || {};

  if (!transcript || !theme) {
    return res.status(400).json({ error: "Both transcript and theme are required." });
  }
  if (transcript.length > 400000) {
    return res.status(413).json({ error: "Transcript too long. Trim to the relevant sections." });
  }

  try {
    const parsed = await scoreTranscript({ transcript, theme });
    return res.status(200).json(parsed);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message || "Unexpected server error" });
  }
}
