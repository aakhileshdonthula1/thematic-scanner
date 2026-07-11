import React, { useState } from "react";

// ---- Sample transcript so the tool demos instantly ----
const SAMPLE_TRANSCRIPT = `Operator: Good afternoon and welcome to the Q3 earnings call. I'll now turn it over to the CEO.

CEO: Thank you. We had a strong quarter. Revenue grew 14% year over year. I want to spend real time on what we're seeing in the metabolic and obesity space, because it's reshaping our category. The rise of GLP-1 therapies has clearly affected consumer behavior. We've seen softness in our snacking and confectionery segment, which we partly attribute to appetite suppression effects among GLP-1 users. That said, we view this as an opportunity. We are reformulating toward high-protein, portion-controlled offerings that align with how these consumers now eat.

CFO: To add some numbers — snacking volumes were down 3% in the quarter. We believe roughly half of that is GLP-1 related based on our consumer panel data. We are not changing full-year guidance, but we are watching this closely. We've also accelerated R&D spend toward functional nutrition.

Analyst (Morgan): Can you quantify the reformulation timeline?

CEO: We expect the first high-protein line extensions to ship in the first half of next year. We're also evaluating partnerships in the medical nutrition space, though nothing to announce today.`;

const SAMPLE_THEME = "GLP-1 exposure";

const SUGGESTED_THEMES = [
  "GLP-1 exposure",
  "AI capex",
  "Tariff risk",
  "Reshoring",
  "Pricing power",
  "Labor cost inflation",
];

const LOADING_LINES = [
  "Reading the transcript…",
  "Isolating theme-relevant passages…",
  "Scoring exposure and direction…",
  "Pulling verbatim evidence…",
  "Checking what management didn't say…",
];

const DIRECTION_LABEL = {
  tailwind: "Tailwind",
  headwind: "Headwind",
  mixed: "Mixed",
  neutral: "Neutral",
};

function Gauge({ score }) {
  const w = 520;
  const clamped = Math.max(0, Math.min(100, Number(score) || 0));
  const x = 20 + (clamped / 100) * (w - 40);
  const ticks = [0, 25, 50, 75, 100];
  return (
    <div className="gauge" aria-label={`Exposure score ${clamped} out of 100`}>
      <svg viewBox={`0 0 ${w} 74`} role="img">
        <line x1="20" y1="40" x2={w - 20} y2="40" stroke="#d7dad2" strokeWidth="6" strokeLinecap="round" />
        <line x1="20" y1="40" x2={x} y2="40" stroke="#1d5b45" strokeWidth="6" strokeLinecap="round" />
        {ticks.map((t) => {
          const tx = 20 + (t / 100) * (w - 40);
          return (
            <g key={t}>
              <line x1={tx} y1="48" x2={tx} y2="56" stroke="#8b938c" strokeWidth="1.5" />
              <text x={tx} y="70" textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="11" fill="#8b938c">
                {t}
              </text>
            </g>
          );
        })}
        <line x1={x} y1="22" x2={x} y2="52" stroke="#17211b" strokeWidth="2.5" />
        <circle cx={x} cy="40" r="5" fill="#17211b" />
      </svg>
    </div>
  );
}

export default function App() {
  const [transcript, setTranscript] = useState("");
  const [theme, setTheme] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingLine, setLoadingLine] = useState(LOADING_LINES[0]);
  const [error, setError] = useState(null);

  const loadSample = () => {
    setTranscript(SAMPLE_TRANSCRIPT);
    setTheme(SAMPLE_THEME);
    setResult(null);
    setError(null);
  };

  const runScan = async () => {
    if (!transcript.trim() || !theme.trim() || loading) return;
    setLoading(true);
    setError(null);
    setResult(null);

    let i = 0;
    const ticker = setInterval(() => {
      i = (i + 1) % LOADING_LINES.length;
      setLoadingLine(LOADING_LINES[i]);
    }, 2200);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ transcript, theme }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      clearInterval(ticker);
      setLoading(false);
      setLoadingLine(LOADING_LINES[0]);
    }
  };

  const wordCount = transcript.trim() ? transcript.trim().split(/\s+/).length : 0;
  const today = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

  return (
    <div className="shell">
      <header className="masthead">
        <h1>
          Thematic <em>Exposure</em> Scanner
        </h1>
        <div className="masthead-meta">Equity research tooling · {today}</div>
      </header>
      <p className="tagline">
        Paste an earnings call. Name a theme. Get a scored, evidence-backed analyst read in seconds.
      </p>

      <main className="workbench">
        {/* -------- Input pane -------- */}
        <section className="pane" aria-label="Scan inputs">
          <div className="pane-label">
            <span>Inputs</span>
            <span className="count">{wordCount.toLocaleString()} words</span>
          </div>
          <div className="pane-body">
            <div className="field">
              <label htmlFor="theme">Theme</label>
              <input
                id="theme"
                type="text"
                value={theme}
                placeholder="e.g. GLP-1 exposure, AI capex, tariff risk"
                onChange={(e) => setTheme(e.target.value)}
              />
              <div className="theme-chips" style={{ marginTop: 8 }}>
                {SUGGESTED_THEMES.map((t) => (
                  <button key={t} type="button" className="chip" onClick={() => setTheme(t)}>
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <label htmlFor="transcript">Transcript</label>
              <textarea
                id="transcript"
                value={transcript}
                placeholder="Paste the full earnings call transcript or the management commentary sections…"
                onChange={(e) => setTranscript(e.target.value)}
              />
            </div>

            <div className="run-row">
              <button
                type="button"
                className="run-btn"
                onClick={runScan}
                disabled={loading || !transcript.trim() || !theme.trim()}
              >
                {loading ? "Scanning…" : "Run scan"}
              </button>
              <button type="button" className="sample-btn" onClick={loadSample}>
                Load sample
              </button>
            </div>
          </div>
        </section>

        {/* -------- Results pane -------- */}
        <section aria-label="Scan results" aria-live="polite">
          {loading && (
            <div className="note">
              <div className="status">
                <div className="spinner" aria-hidden="true"></div>
                <div>{loadingLine}</div>
              </div>
            </div>
          )}

          {!loading && error && (
            <div className="note" style={{ padding: 0 }}>
              <div className="error-box">
                Scan failed: {error}
                <br />
                Check the transcript length and try again.
              </div>
            </div>
          )}

          {!loading && !error && !result && (
            <div className="note note-empty">
              No scan yet.
              <br />
              Load the sample transcript to see a full read,
              <br />
              or paste your own and name a theme.
            </div>
          )}

          {!loading && !error && result && (
            <article className="note">
              <div className="note-header">
                <div>
                  <div className="company-name">{result.company?.name || "Unknown company"}</div>
                  <div className="company-line">
                    {result.company?.ticker && <span className="ticker">{result.company.ticker}</span>}
                    <span className="id-confidence">
                      identity {result.company?.confidence || "unknown"}
                    </span>
                  </div>
                </div>
                <div className="theme-tag">{theme}</div>
              </div>

              <div className="score-block">
                <div>
                  <div className="score-num">
                    {result.score}
                    <span className="of"> /100</span>
                  </div>
                  <div className="score-caption">Exposure score</div>
                  <div className="badges">
                    <span className={`badge ${result.direction || "neutral"}`}>
                      {DIRECTION_LABEL[result.direction] || "Neutral"}
                    </span>
                    <span className="badge conf">{result.confidence} confidence</span>
                  </div>
                </div>
                <Gauge score={result.score} />
              </div>

              <div className="section">
                <h3>Analyst read</h3>
                <p className="summary-text">{result.summary}</p>
              </div>

              {result.evidence?.length > 0 && (
                <div className="section">
                  <h3>Evidence from the call</h3>
                  {result.evidence.map((ev, idx) => (
                    <div className="evidence-item" key={idx}>
                      <p className="evidence-quote">
                        <mark>&ldquo;{ev.quote}&rdquo;</mark>
                      </p>
                      <p className="evidence-meta">
                        <span className="speaker">{ev.speaker}</span> — {ev.interpretation}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {result.omissions?.length > 0 && (
                <div className="section">
                  <h3>What management didn&rsquo;t address</h3>
                  <ul className="plain-list omissions">
                    {result.omissions.map((o, idx) => (
                      <li key={idx}>{o}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.watchItems?.length > 0 && (
                <div className="section">
                  <h3>Watch items for next quarter</h3>
                  <ul className="plain-list watch">
                    {result.watchItems.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}
            </article>
          )}
        </section>
      </main>

      <footer className="footer">
        Built by Aakhilesh Yaddanapudi · Analysis is model-generated and evidence-linked — verify quotes against the source before acting on them.
      </footer>
    </div>
  );
}
