import React, { useState } from "react";
import ThemeField from "./ThemeField.jsx";
import ResultDetail from "./ResultDetail.jsx";
import TickerScan from "./TickerScan.jsx";

// ---- Sample transcript so the tool demos instantly ----
const SAMPLE_TRANSCRIPT = `Operator: Good afternoon and welcome to the Q3 earnings call. I'll now turn it over to the CEO.

CEO: Thank you. We had a strong quarter. Revenue grew 14% year over year. I want to spend real time on what we're seeing in the metabolic and obesity space, because it's reshaping our category. The rise of GLP-1 therapies has clearly affected consumer behavior. We've seen softness in our snacking and confectionery segment, which we partly attribute to appetite suppression effects among GLP-1 users. That said, we view this as an opportunity. We are reformulating toward high-protein, portion-controlled offerings that align with how these consumers now eat.

CFO: To add some numbers — snacking volumes were down 3% in the quarter. We believe roughly half of that is GLP-1 related based on our consumer panel data. We are not changing full-year guidance, but we are watching this closely. We've also accelerated R&D spend toward functional nutrition.

Analyst (Morgan): Can you quantify the reformulation timeline?

CEO: We expect the first high-protein line extensions to ship in the first half of next year. We're also evaluating partnerships in the medical nutrition space, though nothing to announce today.`;

const SAMPLE_THEME = "GLP-1 exposure";

const LOADING_LINES = [
  "Reading the transcript…",
  "Isolating theme-relevant passages…",
  "Scoring exposure and direction…",
  "Pulling verbatim evidence…",
  "Checking what management didn't say…",
];

export default function App() {
  const [mode, setMode] = useState("single"); // "single" | "tickers"
  const [theme, setTheme] = useState("");
  const [transcript, setTranscript] = useState("");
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
        Paste an earnings call, or scan a list of tickers. Name a theme. Get a scored, evidence-backed analyst
        read in seconds.
      </p>

      <div className="mode-tabs" role="tablist" aria-label="Scan mode">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "single"}
          className={`mode-tab ${mode === "single" ? "active" : ""}`}
          onClick={() => setMode("single")}
        >
          Single transcript
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "tickers"}
          className={`mode-tab ${mode === "tickers" ? "active" : ""}`}
          onClick={() => setMode("tickers")}
        >
          Ticker list
        </button>
      </div>

      {mode === "tickers" ? (
        <TickerScan theme={theme} setTheme={setTheme} />
      ) : (
        <main className="workbench">
          {/* -------- Input pane -------- */}
          <section className="pane" aria-label="Scan inputs">
            <div className="pane-label">
              <span>Inputs</span>
              <span className="count">{wordCount.toLocaleString()} words</span>
            </div>
            <div className="pane-body">
              <ThemeField theme={theme} setTheme={setTheme} />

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

            {!loading && !error && result && <ResultDetail result={result} theme={theme} />}
          </section>
        </main>
      )}

      <footer className="footer">
        Built by Aakhilesh Donthula · Analysis is model-generated and evidence-linked — verify quotes against the
        source before acting on them.
      </footer>
    </div>
  );
}
