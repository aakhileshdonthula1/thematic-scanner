import Gauge from "./Gauge.jsx";
import { DIRECTION_LABEL } from "./constants.js";

// The full analyst-read card: header, score/gauge, evidence, omissions,
// watch items. Used for the single-transcript result and for an expanded
// row in the ticker-list results table — same shape either way.
export default function ResultDetail({ result, theme }) {
  return (
    <article className="note">
      <div className="note-header">
        <div>
          <div className="company-name">{result.company?.name || "Unknown company"}</div>
          <div className="company-line">
            {result.company?.ticker && <span className="ticker">{result.company.ticker}</span>}
            <span className="id-confidence">identity {result.company?.confidence || "unknown"}</span>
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
  );
}
