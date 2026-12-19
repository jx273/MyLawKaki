"use client";

import { useI18n } from "@/lib/i18n";

export function Chip({ on, children, onClick }: { on: boolean; children: React.ReactNode; onClick: () => void }) {
  const { t } = useI18n();
  return (
    <button type="button" onClick={onClick} aria-pressed={on} className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium ${on ? "border-accent bg-accent text-accent-fg" : "border-line bg-surface text-muted hover:text-fg"}`}>
      {typeof children === "string" ? t(children) : children}
    </button>
  );
}

export function Pill({ tone, children }: { tone: "ok" | "wait" | "bad" | "plain"; children: React.ReactNode }) {
  const { t } = useI18n();
  const c = tone === "ok" ? "bg-accent-soft text-accent" : tone === "wait" ? "bg-warn-soft text-warn" : tone === "bad" ? "bg-bad-soft text-bad" : "bg-user text-muted";
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${c}`}>{typeof children === "string" ? t(children) : children}</span>;
}

export const FIELD = "w-full rounded-xl border border-line bg-surface px-4 py-3 text-base outline-none focus:border-accent focus:ring-4 focus:ring-accent-soft";
export const BTN = "rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-accent-fg shadow-sm hover:opacity-90 disabled:opacity-40";
export const BTN2 = "rounded-xl border border-line bg-surface px-5 py-3 text-sm font-medium hover:border-accent";

/** Accessible on/off switch. */
export function Switch({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  const { t } = useI18n();
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={t(label)} disabled={disabled} onClick={() => onChange(!on)} className={`relative h-7 w-12 shrink-0 rounded-full border transition-colors disabled:opacity-40 ${on ? "border-accent bg-accent" : "border-line bg-user"}`}>
      <span className={`absolute top-0.5 h-5 w-5 rounded-full shadow transition-all ${on ? "left-[26px] bg-accent-fg" : "left-0.5 bg-surface"}`} />
    </button>
  );
}

/** Segmented control for a small set of exclusive choices. */
export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { id: T; label: string }[]; label: string }) {
  const { t } = useI18n();
  return (
    <div role="radiogroup" aria-label={t(label)} className="inline-flex rounded-full border border-line bg-user p-1">
      {options.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)} className={`rounded-full px-4 py-1.5 text-sm font-medium ${value === o.id ? "bg-surface text-fg shadow-sm" : "text-muted hover:text-fg"}`}>
          {t(o.label)}
        </button>
      ))}
    </div>
  );
}
