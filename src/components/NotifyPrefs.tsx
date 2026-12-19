"use client";

import { BellRing, Mail, Smartphone } from "lucide-react";
import { TOPIC_OPTIONS, usePrefs } from "@/lib/notify";
import { useI18n } from "@/lib/i18n";
import { Segmented, Switch } from "./Chips";

function Row({ title, hint, on, onChange }: { title: string; hint: string; on: boolean; onChange: (v: boolean) => void }) {
  const { t } = useI18n();
  return (
    <div className="flex items-center gap-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-medium">{t(title)}</p>
        <p className="text-xs leading-snug text-muted">{t(hint)}</p>
      </div>
      <Switch on={on} onChange={onChange} label={title} />
    </div>
  );
}

/** The user decides what to be told about, which topics, and how. */
export function NotifyPrefs() {
  const { t } = useI18n();
  const { prefs, setPrefs, who } = usePrefs();
  const toggleTopic = (tp: string) => setPrefs({ topics: prefs.topics.includes(tp) ? prefs.topics.filter((x) => x !== tp) : [...prefs.topics, tp] });
  return (
    <div className="space-y-5">
      {who === "guest" && <p className="rounded-xl bg-gold-soft p-3 text-xs leading-relaxed">{t("You are a guest. Your choices are kept on this device, and notifications start when you sign in.")}</p>}
      <section className="card divide-y divide-line rounded-2xl px-4">
        <div>
          <Row title="Law updates" hint="New or changed employment laws and guidelines." on={prefs.law} onChange={(v) => setPrefs({ law: v })} />
          {prefs.law && (
            <div className="pb-4">
              <p className="mb-2 text-xs font-medium text-muted">{t("Which topics do you want?")}</p>
              <div className="flex flex-wrap gap-2">
                {TOPIC_OPTIONS.map((tp) => {
                  const on = prefs.topics.includes(tp);
                  return (
                    <button key={tp} type="button" aria-pressed={on} onClick={() => toggleTopic(tp)} className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${on ? "border-accent bg-accent text-accent-fg" : "border-line bg-surface text-muted hover:text-fg"}`}>{t(tp)}</button>
                  );
                })}
              </div>
              {prefs.topics.length === 0 && <p className="mt-2 text-xs text-warn">{t("No topic selected, so you will not get any law update.")}</p>}
            </div>
          )}
        </div>
        <Row title="Replies from your lawyer" hint="When a lawyer sends you a message." on={prefs.lawyer} onChange={(v) => setPrefs({ lawyer: v })} />
        <Row title="Consultation status" hint="When a request is accepted, declined, or completed." on={prefs.status} onChange={(v) => setPrefs({ status: v })} />
        <Row title="Plan and question limit" hint="When you are close to your daily question limit." on={prefs.plan} onChange={(v) => setPrefs({ plan: v })} />
      </section>
      <section className="card divide-y divide-line rounded-2xl px-4">
        <p className="eyebrow flex items-center gap-2 pt-4 pb-2"><BellRing size={13} />{t("How to tell me")}</p>
        <div className="flex items-center gap-4 py-3">
          <Smartphone size={18} className="shrink-0 text-muted" />
          <p className="flex-1 text-[15px] font-medium">{t("In the app")}</p>
          <Switch on={prefs.inApp} onChange={(v) => setPrefs({ inApp: v })} label={t("In the app")} />
        </div>
        <div className="flex items-center gap-4 py-3">
          <Mail size={18} className="shrink-0 text-muted" />
          <div className="flex-1">
            <p className="text-[15px] font-medium">{t("Email")}</p>
            <p className="text-xs text-muted">{t("Simulated in the prototype. No email is sent.")}</p>
          </div>
          <Switch on={prefs.email} onChange={(v) => setPrefs({ email: v })} label={t("Email")} />
        </div>
        {prefs.email && (
          <div className="py-3">
            <p className="mb-2 text-xs font-medium text-muted">{t("Email frequency")}</p>
            <Segmented label={t("Email frequency")} value={prefs.digest} onChange={(v) => setPrefs({ digest: v })} options={[{ id: "instant", label: "Right away" }, { id: "weekly", label: "Weekly summary" }]} />
          </div>
        )}
      </section>
    </div>
  );
}
