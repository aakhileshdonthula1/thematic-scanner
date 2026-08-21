export default function Gauge({ score }) {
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
