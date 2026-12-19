/** The brand mark of the app: a small constellation that draws itself. Decorative only. */
const PTS = [[18, 120], [70, 70], [128, 96], [176, 36], [230, 78], [214, 140]];
const LINES = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [2, 5]];

export function SkyArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 250 170" className={className} aria-hidden fill="none">
      {LINES.map(([a, b], i) => (
        <line key={i} x1={PTS[a][0]} y1={PTS[a][1]} x2={PTS[b][0]} y2={PTS[b][1]} pathLength={1} stroke="currentColor" strokeOpacity={0.35} strokeWidth={1.2} className="sky-line" style={{ animationDelay: `${i * 0.25}s` }} />
      ))}
      {PTS.map(([x, y], i) => (
        <g key={i} style={{ animation: `twinkle ${3 + (i % 3)}s ${i * 0.4}s infinite` }}>
          <circle cx={x} cy={y} r={i === 2 || i === 3 ? 9 : 6} fill="var(--gold)" fillOpacity={0.14} />
          <circle cx={x} cy={y} r={i === 2 || i === 3 ? 3.6 : 2.4} fill="var(--gold)" />
        </g>
      ))}
    </svg>
  );
}
