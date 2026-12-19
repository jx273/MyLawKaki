"use client";

import { useState } from "react";
import { useAccountStored } from "@/lib/account-store";
import { useAuth } from "@/lib/auth";
import type { CaseFile } from "@/lib/case";
import { useDirectory } from "@/lib/directory";
import { useI18n } from "@/lib/i18n";
import { AREAS } from "@/lib/lawyers";
import { createSession, maskText } from "@/lib/pii";
import { readStored, type Consult } from "@/lib/store";
import { FIELD } from "./Chips";
import { PageHeader } from "./LawyersTab";

export const MAX_SCREENING_RECIPIENTS = 3;

export function BookFlow({ ids, initialCaseId, onBack, onSend }: {
  ids: string[];
  initialCaseId?: string;
  onBack: () => void;
  onSend: (requests: Consult[]) => void;
}) {
  const { t } = useI18n();
  const { user } = useAuth();
  const { verified } = useDirectory();
  const lawyers = verified.filter((lawyer) => ids.includes(lawyer.id)).slice(0, MAX_SCREENING_RECIPIENTS);
  const [cases, setCases] = useAccountStored<CaseFile[]>("mlk-cases", []);
  const [current, setCurrent] = useAccountStored<CaseFile | null>("mlk-mycase", null);
  const [sourceId, setSourceId] = useState(initialCaseId ?? current?.id ?? "");
  const source = cases.find((item) => item.id === sourceId) ?? (sourceId && current?.id === sourceId ? current : undefined);
  const [category, setCategory] = useState("Workplace disputes");
  const [note, setNote] = useState("");
  const [anonymous, setAnonymous] = useState(true);
  const [hideWork, setHideWork] = useState(true);
  const [reviewed, setReviewed] = useState(false);
  const [error, setError] = useState("");
  const topic = source?.brief.issue.category ?? category;
  const existing = source?.brief;
  const hidden = [user?.email, ...(anonymous ? [user?.name, existing?.client.name, existing?.client.phone] : []),
    ...(hideWork ? [existing?.employer.name, existing?.employer.address, existing?.employment.position, existing?.employment.salary] : [])]
    .filter((value): value is string => !!value && value.trim().length >= 3);
  const redacted = hidden.reduce((value, term) => value.replaceAll(
    new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), "[Hidden]",
  ), note.trim());
  const summary = maskText(redacted, createSession()).masked;

  const send = (now: number) => {
    if (!user || !summary || !reviewed || !lawyers.length) return;
    const caseId = source?.id ?? crypto.randomUUID();
    const prior = readStored<Consult[]>("mlk-consults", []);
    const available = lawyers.filter((lawyer) => !prior.some((request) => request.client?.email === user.email &&
      request.caseId === caseId && request.lawyerId === lawyer.id &&
      (request.status === "accepted" || request.status === "pending")));
    if (!available.length) return setError("These lawyers already have an open request for this case.");
    if (available.length !== lawyers.length) return setError("Some recipients already have an open request. Go back and select different lawyers.");
    if (!source?.id) {
      const draft: CaseFile = {
        id: caseId, createdAt: now, docs: [], links: [],
        brief: {
          client: { name: user.name, email: user.email, phone: "", location: "" },
          employer: { name: "", address: "" },
          employment: { position: "", startDate: "", salary: "", contract: "" },
          issue: { category: topic, title: topic, summary },
          timeline: [], amount: "", wants: "", openQuestions: [],
          basedOn: { chats: [], documents: 0 },
        },
      };
      setCases((items) => [draft, ...items]);
      setCurrent(draft);
    }
    onSend(available.map((lawyer) => ({
      id: crypto.randomUUID(), lawyerId: lawyer.id, caseId, caseTitle: topic,
      topic, note: summary, anonymous, hideWorkDetails: hideWork,
      slot: "Time to be arranged", fee: lawyer.fee, serviceFee: Math.round(lawyer.fee * 10) / 100,
      applicationMode: "summary_first", screeningVersion: 1, approached: false,
      status: "pending", paidWith: "pending", paidAt: now, messages: [],
      client: { name: anonymous ? "Anonymous Client" : user.name, email: user.email },
    })));
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader title={t("Send screening summary")} onBack={onBack} />
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto max-w-xl space-y-4">
          <section className="card space-y-3 rounded-2xl p-4">
            <p className="text-sm font-semibold">{t("Recipients")}</p>
            <p className="text-sm text-muted">{lawyers.map((lawyer) => lawyer.name).join(" · ")}</p>
            <label className="block text-sm font-medium">{t("Case")}
              <select className={`${FIELD} mt-1`} value={sourceId} onChange={(event) => { setSourceId(event.target.value); setReviewed(false); }}>
                <option value="">{t("New case")}</option>
                {cases.map((item) => <option key={item.id} value={item.id}>{t(item.brief.issue.title)}</option>)}
                {current?.id && !cases.some((item) => item.id === current.id) && <option value={current.id}>{t(current.brief.issue.title)}</option>}
              </select>
            </label>
            {!source && <label className="block text-sm font-medium">{t("Practice area")}
              <select className={`${FIELD} mt-1`} value={category} onChange={(event) => { setCategory(event.target.value); setReviewed(false); }}>
                {AREAS.filter((area) => area !== "All").map((area) => <option key={area} value={area}>{t(area)}</option>)}
              </select>
            </label>}
          </section>
          <section className="card space-y-3 rounded-2xl p-4">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={anonymous} onChange={(event) => { setAnonymous(event.target.checked); setReviewed(false); }} />{t("Hide my identity during screening")}</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={hideWork} onChange={(event) => { setHideWork(event.target.checked); setReviewed(false); }} />{t("Hide employer and work details")}</label>
            <label className="block text-sm font-medium">{t("Short summary")}
              <textarea className={`${FIELD} mt-1`} rows={4} maxLength={700} value={note} onChange={(event) => { setNote(event.target.value); setReviewed(false); }} placeholder={t("Explain what happened and what help you want. Avoid names and identifying details.")} />
            </label>
            {existing?.issue.summary && <button type="button" className="text-sm font-semibold text-accent" onClick={() => { setNote(t(existing.issue.summary).slice(0, 700)); setReviewed(false); }}>{t("Copy case summary to edit")}</button>}
          </section>
          <section className="card space-y-3 rounded-2xl p-4">
            <h2 className="font-semibold">{t("What the lawyers will see")}</h2>
            <p className="text-xs text-muted">{t(topic)} · {anonymous ? t("Anonymous Client") : user?.name}</p>
            <p className="whitespace-pre-wrap text-sm">{summary || t("Your summary preview appears here.")}</p>
            <p className="text-xs text-muted">{t("Original files and chat history stay with you. Check the preview for identifying details.")}</p>
            <label className="flex items-start gap-2 text-sm"><input className="mt-1" type="checkbox" checked={reviewed} disabled={!summary} onChange={(event) => setReviewed(event.target.checked)} />{t("I have reviewed what will be shared.")}</label>
          </section>
          {error && <p role="alert" className="text-sm text-bad">{t(error)}</p>}
        </div>
      </div>
      <div className="border-t border-line bg-surface p-3">
        <button onClick={(event) => send(Math.round(performance.timeOrigin + event.timeStamp))} disabled={!reviewed || !summary || !lawyers.length} className="mx-auto block w-full max-w-xl rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-accent-fg disabled:opacity-40">
          {lawyers.length === 1 ? t("Send summary") : t("Send summary to {n} lawyers", { n: lawyers.length })}
        </button>
      </div>
    </div>
  );
}
