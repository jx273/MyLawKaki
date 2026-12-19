"use client";

import { useEffect } from "react";
import { ExternalLink, X } from "lucide-react";
import type { Source } from "@/lib/types";
import { useI18n } from "@/lib/i18n";

export function SourcesSheet({ sources, onClose }: { sources: Source[]; onClose: () => void }) {
  const { t } = useI18n();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={t("Sources")}>
      <div className="absolute inset-0 bg-black/40" style={{ animation: "fade-in .2s" }} onClick={onClose} />
      <div
        className="relative max-h-[80dvh] w-full overflow-y-auto rounded-t-[28px] bg-surface p-5 pb-[max(env(safe-area-inset-bottom),1.25rem)] shadow-xl sm:max-w-lg sm:rounded-[28px]"
        style={{ animation: "sheet-up .25s ease-out" }}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold">{t("Sources")}</h2>
          <button onClick={onClose} aria-label={t("Close")} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-user">
            <X size={20} />
          </button>
        </div>
        <ul className="space-y-3">
          {sources.map((s) => (
            <li key={s.id} className="rounded-2xl border border-line p-4">
              <p className="text-sm font-semibold">{s.act}</p>
              <p className="mt-0.5 text-xs text-accent">
                {t(s.label)}
                {s.demo ? ` · ${t("demo")}` : ""}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-muted">{t(s.excerpt)}</p>
              <a
                href={s.url}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-accent"
              >
                {t("Open official source")} <ExternalLink size={14} />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
