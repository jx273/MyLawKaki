"use client";

import { useEffect, useRef } from "react";
import { ArrowUp, Square } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export function Composer({
  value,
  onChange,
  onSend,
  onStop,
  busy,
}: {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  onStop: () => void;
  busy: boolean;
}) {
  const { t } = useI18n();
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 168) + "px";
  }, [value]);

  const canSend = value.trim().length > 0 && !busy;

  return (
    <div className="mx-auto w-full max-w-3xl px-3 pb-[max(env(safe-area-inset-bottom),0.5rem)] sm:px-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (canSend) onSend();
        }}
        className="flex items-end gap-2 card rounded-3xl py-2 pl-5 pr-2 focus-within:border-accent focus-within:ring-4 focus-within:ring-accent-soft"
      >
        <textarea
          ref={ref}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            const touch = window.matchMedia("(pointer: coarse)").matches;
            if (e.key === "Enter" && !e.shiftKey && !touch && !e.nativeEvent.isComposing) {
              e.preventDefault();
              if (canSend) onSend();
            }
          }}
          placeholder={t("Ask about your job, pay or leave")}
          aria-label={t("Message MyLawKaki")}
          className="max-h-40 min-h-[40px] flex-1 resize-none bg-transparent py-2 text-base leading-6 outline-none placeholder:text-muted"
        />
        {busy ? (
          <button
            type="button"
            onClick={onStop}
            aria-label={t("Stop")}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-fg text-bg"
          >
            <Square size={14} fill="currentColor" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!canSend}
            aria-label={t("Send")}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-accent-fg disabled:opacity-25"
          >
            <ArrowUp size={20} strokeWidth={2.4} />
          </button>
        )}
      </form>
      <p className="px-2 pb-1 pt-2 text-center text-[11px] leading-snug text-muted">
        {t("MyLawKaki gives general information about employment law in Peninsular Malaysia. It is not legal advice.")}
      </p>
    </div>
  );
}
