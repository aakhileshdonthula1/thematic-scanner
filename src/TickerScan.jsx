import { useState, Fragment } from "react";
import ThemeField from "./ThemeField.jsx";
import ResultDetail from "./ResultDetail.jsx";
import { DIRECTION_LABEL } from "./constants.js";

const MAX_TICKERS = 15;

const SAMPLE_TICKERS = "NVDA, LLY, PEP";

const LOADING_LINES = [
  "Fetching latest transcripts…",
  "Scoring exposure against theme…",
  "Ranking companies…",
  "Larger lists can take a minute or two…",
];

function parseTickers(raw) {
  return [...new Set(String(raw || "").split(/[,\s]+/).map((t) => t.trim().toUpperCase()).filter(Boolean))];
}

function StatusCell({ row }) {
  if (row.status === "no_transcript") {
    return <span className="row-status muted">No transcript found</span>;
  }
  if (row.status === "error") {
    return <span className="row-status error">Error</span>;
  }
  return (
    <span className={`badge ${row.direction || "neutral"}`}>
      {DIRECTION_LABEL[row.direction] || "Neutral"}
    </span>
  );
}

export default function TickerScan({ theme, setTheme }) {
  const [tickersInput, setTickersInput] = useState("");
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingLine, setLoadingLine] = useState(LOADING_LINES[0]);
  const [error, setError] = useState(null);
  const [expanded, setExpanded] = useState(null);

  const tickers = parseTickers(tickersInput);
  const tooMany = tickers.length > MAX_TICKERS;

  const loadSample = () => {
    setTickersInput(SAMPLE_TICKERS);
    setTheme("GLP-1 exposure");
    setResults(null);
    setError(null);
  };

  const runScan = async () => {
    if (!tickers.length || !theme.trim() || tooMany || loading) return;
    setLoading(true);
    setError(null);
    setResults(null);
    setExpanded(null);

    let i = 0;
    const ticker = setInterval(() => {
      i = (i + 1) % LOADING_LINES.length;
      setLoadingLine(LOADING_LINES[i]);
    }, 3000);

    try {
      const res = await fetch("/api/scan-tickers", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ tickers, theme }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
      setResults(data.results);
    } catch (err) {
      setError(err.message);
    } finally {
      clearInterval(ticker);
      setLoading(false);
      setLoadingLine(LOADING_LINES[0]);
    }
  };

  const toggleRow = (t) => {
    setExpanded((cur) => (cur === t ? null : t));
  };

  return (
    <main className="workbench">
      {/* -------- Input pane -------- */}
      <section className="pane" aria-label="Scan inputs">
        <div className="pane-label">
          <span>Inputs</span>
          <span className="count">
            {tickers.length}/{MAX_TICKERS} tickers
          </span>
        </div>
        <div className="pane-body">
          <ThemeField theme={theme} setTheme={setTheme} />

          <div className="field">
            <label htmlFor="tickers">Tickers</label>
            <input
              id="tickers"
              type="text"
              value={tickersInput}
              placeholder="e.g. NVDA, LLY, PEP"
              onChange={(e) => setTickersInput(e.target.value)}
            />
            {tooMany && (
              <div className="field-warning">
                {tickers.length} tickers entered — limit is {MAX_TICKERS} per scan.
              </div>
            )}
          </div>

          <div className="run-row">
            <button
              type="button"
              className="run-btn"
              onClick={runScan}
              disabled={loading || !tickers.length || !theme.trim() || tooMany}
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
              Check the ticker list and try again.
            </div>
          </div>
        )}

        {!loading && !error && !results && (
          <div className="note note-empty">
            No scan yet.
            <br />
            Load the sample tickers to see a ranked read,
            <br />
            or enter your own list and name a theme.
          </div>
        )}

        {!loading && !error && results && (
          <div className="note" style={{ padding: 0 }}>
            <table className="rank-table">
              <thead>
                <tr>
                  <th className="col-rank">#</th>
                  <th>Ticker</th>
                  <th>Company</th>
                  <th className="col-score">Score</th>
                  <th>Direction</th>
                  <th>Confidence</th>
                </tr>
              </thead>
              <tbody>
                {results.map((row, idx) => {
                  const isOk = row.status === "ok";
                  const isOpen = expanded === row.ticker;
                  return (
                    <Fragment key={row.ticker}>
                      <tr
                        className={`rank-row ${isOk ? "clickable" : ""} ${isOpen ? "open" : ""}`}
                        onClick={() => isOk && toggleRow(row.ticker)}
                        aria-expanded={isOk ? isOpen : undefined}
                      >
                        <td className="col-rank">{idx + 1}</td>
                        <td>
                          <span className="ticker">{row.ticker}</span>
                        </td>
                        <td>{row.company?.name || (isOk ? "Unknown company" : "—")}</td>
                        <td className="col-score">{isOk ? row.score : "—"}</td>
                        <td>
                          <StatusCell row={row} />
                        </td>
                        <td>{isOk ? row.confidence : "—"}</td>
                      </tr>
                      {isOpen && (
                        <tr className="rank-row-detail">
                          <td colSpan={6}>
                            <ResultDetail result={row} theme={theme} />
                          </td>
                        </tr>
                      )}
                      {row.status === "error" && (
                        <tr className="rank-row-detail">
                          <td colSpan={6}>
                            <div className="error-box" style={{ margin: "0 16px 16px" }}>
                              {row.error}
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
