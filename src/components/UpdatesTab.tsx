"use client";

import { useState } from "react";
import { BellPlus, BellRing, ExternalLink, SlidersHorizontal } from "lucide-react";
import { TOPICS } from "@/lib/updates";
import { useUpdateStore } from "@/lib/content";
import { usePrefs } from "@/lib/notify";
import { useUi } from "@/lib/ui";
import { useI18n } from "@/lib/i18n";
import { Chip } from "./Chips";
import { PageHeader } from "./LawyersTab";

export function UpdatesTab({ onCustomise, onBack }: { onCustomise: () => void; onBack?: () => void }) {
  const { t } = useI18n();
  const [topic, setTopic] = useState("For you");
  const { published } = useUpdateStore();
  const { prefs, setPrefs } = usePrefs();
  const { toast } = useUi();
  const followed = prefs.law ? prefs.topics : [];
  const list = published.filter((u) => (topic === "For you" ? followed.includes(u.topic) : topic === "All" || u.topic === topic));
  const follow = (tp: string) => {
    const on = prefs.topics.includes(tp) && prefs.law;
    setPrefs({ law: true, topics: on ? prefs.topics.filter((x) => x !== tp) : [...new Set([...prefs.topics, tp])] });
    toast(t(on ? "Unfollowed {topic}" : "You will be notified about {topic}", { topic: t(tp) }));
  };
  return (
    <div className="flex h-full flex-col">
      <PageHeader bell title={t("Law updates")} onBack={onBack} right={<button onClick={onCustomise} className="mr-1 flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-medium hover:border-accent"><SlidersHorizontal size={14} />{t("Notifications")}</button>} />
      <div className="px-4 pb-3 pt-4">
        <div className="mx-auto max-w-2xl">
          <p className="eyebrow">{t("Law updates")}</p>
          <p className="mt-1 font-display text-3xl font-medium leading-tight">{t("What changed, and [why it matters].").split(/\[|\]/).map((p, i) => (i % 2 ? <span key={i} className="italic text-gold">{p}</span> : p))}</p>
          <p className="mt-2 text-sm text-muted">{followed.length ? t("You follow [{topics}].", { topics: followed.map((x) => t(x)).join(", ") }).split(/\[|\]/).map((p, i) => (i % 2 ? <span key={i} className="font-medium text-fg">{p}</span> : p)) : t("You are not following any topic.")} {t("Entries marked Sample are demo content.")}</p>
          <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1">
            {["For you", ...TOPICS].map((tp) => <Chip key={tp} on={topic === tp} onClick={() => setTopic(tp)}>{tp}</Chip>)}
          </div>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto px-4 pb-6">
        <ul className="mx-auto max-w-2xl space-y-3">
          {list.map((u) => {
            const on = followed.includes(u.topic);
            return (
              <li key={u.id} className="card tab-in rounded-2xl border-l-2 border-l-gold p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs"><span className="eyebrow">{t(u.topic)}</span><span className="ml-2 text-muted">{t(u.date)}</span></p>
                  <button onClick={() => follow(u.topic)} aria-pressed={on} className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${on ? "bg-accent-soft text-accent" : "border border-line text-muted hover:text-fg"}`}>
                    {on ? <BellRing size={13} /> : <BellPlus size={13} />}{t(on ? "Following" : "Follow topic")}
                  </button>
                </div>
                <h2 className="mt-2 font-display text-lg font-semibold leading-snug">{t(u.title)}</h2>
                <p className="mt-2 text-sm leading-relaxed">{t(u.summary)}</p>
                <p className="mt-2 text-sm leading-relaxed text-muted"><span className="font-medium text-fg">{t("Why it matters:")}</span> {t(u.why)}</p>
                <a href={u.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-accent">{t("Official source")} <ExternalLink size={14} /></a>
              </li>
            );
          })}
          {list.length === 0 && (
            <li className="card rounded-2xl p-8 text-center">
              <p className="font-display text-lg font-semibold">{t(topic === "For you" ? "Nothing for the topics you follow" : "No updates in this topic")}</p>
              <p className="mt-1 text-sm text-muted">{t(topic === "For you" ? "Follow a topic to see its updates here, or look at All." : "Try another topic.")}</p>
              <button onClick={() => setTopic("All")} className="mt-4 rounded-xl border border-line px-4 py-2 text-sm font-medium hover:border-accent">{t("Show all updates")}</button>
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
