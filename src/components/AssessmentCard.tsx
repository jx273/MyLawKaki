"use client";

import { AlertTriangle, BookOpenCheck, CalendarClock, Check, Gavel, Lightbulb, Target } from "lucide-react";
import { analyse, type Priority } from "@/lib/analysis";
import type { CaseFile } from "@/lib/case";
import { useI18n } from "@/lib/i18n";

export const PRIORITY_CLS: Record<Priority, string> = { high: "bg-bad-soft text-bad", medium: "bg-warn-soft text-warn", low: "bg-user text-muted" };
const VERDICT = {
  urgent: { label: "Lawyer needed soon", cls: "bg-bad-soft text-bad" },
  recommended: { label: "Lawyer recommended", cls: "bg-warn-soft text-warn" },
  optional: { label: "Lawyer optional", cls: "bg-accent-soft text-accent" },
} as const;

function Sec({ icon: Icon, title, children }: { icon: typeof Gavel; title: string; children: React.ReactNode }) {
  return (
    <section className="mt-5">
      <h4 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted"><Icon size={14} className="text-gold" />{title}</h4>
      <div className="mt-2.5">{children}</div>
    </section>
  );
}

/** Answers the questions a teacher or a client asks first: does this case need a lawyer, why, what did the AI say, and where is help needed. */
export function AssessmentCard({ c, audience }: { c: CaseFile; audience: "client" | "lawyer" }) {
  const { t } = useI18n();
  const { a } = analyse(c);
  const v = VERDICT[a.verdict];
  const lawyer = audience === "lawyer";
  return (
    <div className="card overflow-hidden rounded-3xl">
      <div className="bg-gradient-to-br from-accent-soft to-transparent p-5 pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${v.cls}`}><Gavel size={13} />{t(v.label)}</span>
          {a.deadline && <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium"><CalendarClock size={13} className="text-gold" />{t(a.deadline.label)}</span>}
        </div>
        <h3 className="mt-3 font-display text-2xl font-semibold leading-tight">{lawyer ? t("Why the AI flagged this case") : t(a.headline)}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">{t(a.summary)}</p>
      </div>
      <div className="px-5 pb-5">
        {a.deadline && (
          <div className="mt-1 flex items-start gap-3 rounded-2xl bg-warn-soft p-3.5 text-sm text-warn">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            <p><span className="font-semibold">{t(a.deadline.label)}.</span> {t(a.deadline.detail)}</p>
          </div>
        )}
        <Sec icon={Lightbulb} title={lawyer ? t("Why this case needs a lawyer") : t("Why you need a lawyer")}>
          <ol className="space-y-2.5">
            {a.why.map((w, i) => (
              <li key={w.title} className="flex gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-fg">{i + 1}</span>
                <p className="text-sm leading-relaxed"><span className="font-semibold">{t(w.title)}.</span> <span className="text-muted">{t(w.detail)}</span></p>
              </li>
            ))}
          </ol>
        </Sec>
        <Sec icon={BookOpenCheck} title={t("What the AI already told the client")}>
          <ul className="space-y-2">
            {a.aiGave.map((g) => (
              <li key={g.point} className="flex items-start gap-2.5 text-sm">
                <Check size={16} className="mt-0.5 shrink-0 text-accent" />
                <span className="min-w-0 flex-1">{t(g.point)}{g.act && <span className="ml-2 inline-block rounded-full bg-user px-2 py-0.5 text-[11px] text-muted">{t(g.act)}</span>}</span>
              </li>
            ))}
          </ul>
        </Sec>
        <Sec icon={Gavel} title={t("Where a lawyer can help")}>
          <ul className="space-y-2">
            {a.help.map((h) => (
              <li key={h.id} className="rounded-2xl border border-line bg-surface p-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="min-w-0 flex-1 text-sm font-semibold">{t(h.task)}</p>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${PRIORITY_CLS[h.priority]}`}>{t(h.priority)}</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-muted">{t(h.detail)}{h.due && <span className="font-medium text-fg"> · {t(h.due)}</span>}</p>
              </li>
            ))}
          </ul>
        </Sec>
        <Sec icon={Target} title={lawyer ? t("Your objectives for this case") : t("What you want from the lawyer")}>
          <ul className="space-y-1.5 text-sm">
            {a.goals.map((g) => <li key={g} className="flex gap-2.5"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />{t(g)}</li>)}
          </ul>
        </Sec>
        <p className="mt-5 text-[11px] text-muted">{t("Demo analysis. General information, not legal advice. The lawyer makes the final assessment.")}</p>
      </div>
    </div>
  );
}
