"use client";

import { useEffect } from "react";
import { BellOff, CalendarCheck, Gauge, MessageCircle, Newspaper, X } from "lucide-react";
import { useInbox, type NotifKind } from "@/lib/notify";
import { useI18n } from "@/lib/i18n";

const ICON: Record<NotifKind, typeof Newspaper> = { law: Newspaper, lawyer: MessageCircle, status: CalendarCheck, plan: Gauge };
const LABEL: Record<NotifKind, string> = { law: "Law update", lawyer: "Lawyer", status: "Consultation", plan: "Plan" };

function ago(at: number, t: (s: string, v?: Record<string, string | number>) => string) {
  if (!at) return "";
  const m = Math.round((Date.now() - at) / 60000);
  return m < 1 ? t("now") : m < 60 ? t("{n} min", { n: m }) : m < 1440 ? t("{n} h", { n: Math.round(m / 60) }) : t("{n} d", { n: Math.round(m / 1440) });
}

export function NotifySheet({ onClose, onGo, onSettings }: { onClose: () => void; onGo: (kind: NotifKind) => void; onSettings: () => void }) {
  const { t } = useI18n();
  const { items, markRead, markAll, unread } = useInbox();
  const body = (s: string) => {
    const m = s.match(/^(.+)\. You will be told when the lawyer accepts or declines\.$/);
    return m ? t("{slot}. You will be told when the lawyer accepts or declines.", { slot: t(m[1]) }) : t(s);
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-start sm:justify-end" role="dialog" aria-modal="true" aria-label={t("Notifications")}>
      <div className="absolute inset-0 bg-black/40" style={{ animation: "fade-in .2s" }} onClick={onClose} />
      <div className="relative flex max-h-[82dvh] w-full flex-col rounded-t-[28px] bg-surface shadow-xl sm:m-4 sm:max-w-sm sm:rounded-[24px]" style={{ animation: "sheet-up .25s ease-out" }}>
        <div className="flex items-center justify-between px-5 pb-2 pt-5">
          <h2 className="font-display text-xl font-semibold">{t("Notifications")}</h2>
          <div className="flex items-center gap-1">
            {unread > 0 && <button onClick={markAll} className="rounded-full px-3 py-1.5 text-xs font-medium text-accent hover:bg-accent-soft">{t("Mark all read")}</button>}
            <button onClick={onClose} aria-label={t("Close")} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-user"><X size={20} /></button>
          </div>
        </div>
        <ul className="min-h-0 flex-1 divide-y divide-line overflow-y-auto px-2">
          {items.map((n) => {
            const Icon = ICON[n.kind];
            return (
              <li key={n.id}>
                <button onClick={() => { markRead([n.id]); onGo(n.kind); onClose(); }} className="flex w-full gap-3 rounded-xl px-3 py-3 text-left hover:bg-user">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent"><Icon size={17} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-muted">{t(LABEL[n.kind])}{n.topic ? ` · ${t(n.topic)}` : ""}<span className="ml-auto font-normal normal-case tracking-normal">{ago(n.at, t)}</span></span>
                    <span className={`mt-0.5 block text-sm leading-snug ${n.unread ? "font-semibold" : ""}`}>{t(n.title)}</span>
                    <span className="mt-0.5 line-clamp-2 block text-xs text-muted">{body(n.body)}</span>
                  </span>
                  {n.unread && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-gold" aria-label={t("Unread")} />}
                </button>
              </li>
            );
          })}
          {items.length === 0 && (
            <li className="px-6 py-12 text-center text-sm text-muted">
              <BellOff size={22} className="mx-auto mb-2" />
              {t("Nothing to show. Sign in, or check which notifications you turned on.")}
            </li>
          )}
        </ul>
        <button onClick={() => { onClose(); onSettings(); }} className="m-3 rounded-xl border border-line py-2.5 text-sm font-medium hover:border-accent">{t("Choose what I get notified about")}</button>
      </div>
    </div>
  );
}
