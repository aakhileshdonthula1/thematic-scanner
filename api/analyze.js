// Vercel serverless function — the backend relay.
// The Anthropic API key lives ONLY here, as an environment variable.
// The browser never sees it. The analysis prompt also lives here,
// which means nobody can rip your prompt out of the frontend bundle.

const SYSTEM_PROMPT = `You are an equity research analyst performing thematic exposure analysis on an earnings call transcript.

Given a transcript and a theme, produce a structured read. Respond with ONLY a valid JSON object — no markdown fences, no preamble — matching exactly this schema:

{
  "company": {
    "name": "string — company name",
    "ticker": "string or null — ticker if stated or confidently inferable",
    "confidence": "stated" | "inferred" | "unknown"
  },
  "score": 0-100,
  "direction": "tailwind" | "headwind" | "mixed" | "neutral",
  "confidence": "high" | "medium" | "low",
  "summary": "2-4 sentence analyst read on the company's exposure to this theme",
  "evidence": [
    {
      "quote": "verbatim quote from the transcript",
      "speaker": "who said it, e.g. CEO, CFO, or name if given",
      "interpretation": "one sentence on why this quote matters for the theme"
    }
  ],
  "omissions": ["things management conspicuously did NOT address relative to this theme"],
  "watchItems": ["specific forward-looking items an analyst should monitor next quarter"]
}

Rules:
- score reflects magnitude of exposure to the theme (0 = no exposure, 100 = business is defined by it), independent of direction.
- direction reflects whether the theme is net positive (tailwind), negative (headwind), mixed, or immaterial (neutral) for this company.
- Every evidence quote must be verbatim from the transcript. Never fabricate quotes.
- If the transcript barely touches the theme, say so honestly: low score, low confidence, short evidence list.
- 3-6 evidence items, 1-4 omissions, 2-4 watch items.
- company.confidence: "stated" if the name appears in the transcript, "inferred" if deduced from context, "unknown" if you cannot tell (then name should be "Unknown company").`;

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
  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({ error: "Server is missing ANTHROPIC_API_KEY. Set it in Vercel project settings." });
  }

  try {
    const upstream = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 3000,
        system: SYSTEM_PROMPT,
        messages: [
          {
            role: "user",
            content: `Theme: ${theme}\n\nTranscript:\n${transcript}`,
          },
        ],
      }),
    });

    const data = await upstream.json();

    if (!upstream.ok) {
      const msg = data?.error?.message || "Upstream API error";
      return res.status(upstream.status).json({ error: msg });
    }

    const text = (data.content || [])
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("\n");

    const clean = text.replace(/```json|```/g, "").trim();

    let parsed;
    try {
      parsed = JSON.parse(clean);
    } catch {
      return res.status(502).json({ error: "The model returned output that couldn't be parsed. Try again." });
    }

    return res.status(200).json(parsed);
  } catch (err) {
    return res.status(500).json({ error: err.message || "Unexpected server error" });
  }
}
