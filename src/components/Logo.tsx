export function Logo({ size = 36 }: { size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-[28%] bg-accent text-accent-fg shadow-sm ring-1 ring-inset ring-white/10"
      style={{ width: size, height: size }}
      aria-hidden
    >
      <svg width={size * 0.58} height={size * 0.58} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3v18M7 21h10M5 7h14" />
        <path d="M5 7l-3 7a3 3 0 0 0 6 0L5 7zM19 7l-3 7a3 3 0 0 0 6 0l-3-7z" style={{ color: "var(--gold)" }} stroke="var(--gold)" />
      </svg>
    </span>
  );
}

export function Wordmark({ size = 22 }: { size?: number }) {
  return (
    <span className="font-display font-semibold tracking-tight" style={{ fontSize: size }}>
      MyLaw<span className="italic text-gold">Kaki</span>
    </span>
  );
}
