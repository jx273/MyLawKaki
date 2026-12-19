"use client";

import { Languages } from "lucide-react";
import { LANGS, useI18n } from "@/lib/i18n";

/** Language picker. `dark` is for the night-sky sidebar. */
export function LangSwitch({ dark, full }: { dark?: boolean; full?: boolean }) {
  const { lang, setLang } = useI18n();
  return (
    <div role="radiogroup" aria-label="Language" className={`inline-flex items-center gap-0.5 rounded-full border p-0.5 ${dark ? "border-white/15" : "border-line bg-user"}`}>
      <Languages size={14} className={`mx-1.5 ${dark ? "text-white/50" : "text-muted"}`} aria-hidden />
      {LANGS.map((l) => (
        <button key={l.id} role="radio" aria-checked={lang === l.id} lang={l.id === "zh" ? "zh-Hans" : l.id} onClick={() => setLang(l.id)} title={l.long} className={`rounded-full px-2.5 py-1 text-xs font-semibold ${lang === l.id ? (dark ? "bg-white/20 text-white" : "bg-surface text-fg shadow-sm") : dark ? "text-white/60 hover:text-white" : "text-muted hover:text-fg"}`}>{full ? l.long : l.label}</button>
      ))}
    </div>
  );
}
