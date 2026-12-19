"use client";

import { useAccountStored } from "@/lib/account-store";
import { useState } from "react";
import { ArrowRight, Check, FolderOpen, MessageCircle, Scale } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { layout, type CaseFile } from "@/lib/case";
import { useDirectory } from "@/lib/directory";
import { AREAS } from "@/lib/lawyers";
import { useMyConsults } from "@/lib/myconsults";
import { Segmented } from "./Chips";
import { CaseBuilder, useChatChoices, useDocLibrary } from "./CaseBuilder";
import { CaseView } from "./CaseView";
import { Avatar, PageHeader } from "./LawyersTab";
import { VaultPanel } from "./VaultPanel";

type Seg = "brief" | "vault" | "talks";

function Steps({ docs, built, talked }: { docs: number; built: boolean; talked: boolean }) {
  const { t } = useI18n();
  const steps = [
    { label: "Documents", done: docs > 0 },
    { label: "Brief", done: built },
    { label: "Lawyer", done: talked },
  ];
  return (
    <ol className="card flex items-center rounded-2xl px-4 py-3.5" aria-label={t("Case progress")}>
      {steps.map((s, i) => (
        <li key={s.label} className="flex flex-1 items-center gap-2 last:flex-none">
          <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${s.done ? "bg-accent text-accent-fg" : "border border-line text-muted"}`}>{s.done ? <Check size={13} strokeWidth={3} /> : i + 1}</span>
          <span className={`text-xs font-medium leading-tight ${s.done ? "text-fg" : "text-muted"}`}>{t(s.label)}</span>
          {i < steps.length - 1 && <span className={`mx-1 h-px flex-1 ${s.done ? "bg-accent" : "bg-line"}`} />}
        </li>
      ))}
    </ol>
  );
}

/** One place for everything about your case: the brief, your encrypted documents, and your consultations. */
export function CaseTab({ onFindLawyer, onOpenConsult, onBack }: { onBack: () => void; onFindLawyer: (caseId?: string) => void; onOpenConsult: (id: string) => void }) {
  const { t } = useI18n();
  const { user, requireAuth } = useAuth();
  const choices = useChatChoices();
  const [library] = useDocLibrary();
  const { find, all } = useDirectory();
  const allConsults = useMyConsults();
  const [mine, setMine] = useAccountStored<CaseFile | null>("mlk-mycase", null);
  const [cases, setCases] = useAccountStored<CaseFile[]>("mlk-cases", []);
  const consults = mine?.id ? allConsults.filter((c) => c.caseId === mine.id) : [];
  const [seg, setSeg] = useState<Seg>("brief");
  const [editing, setEditing] = useState(false);
  const [chatIds, setChatIds] = useState<string[]>([]);
  const [docIds, setDocIds] = useState<string[]>(mine?.docs.map((doc) => doc.id) ?? []);
  const [category, setCategory] = useState(mine?.brief.issue.category ?? "Workplace disputes");

  const [title, setTitle] = useState(mine?.brief.issue.title ?? "");
  const [summary, setSummary] = useState(mine?.brief.issue.summary ?? "");
  const build = () => {
    if (!user || !title.trim() || !summary.trim()) return;
    const docs = layout(library.filter((doc) => docIds.includes(doc.id)));
    const built: CaseFile = {
      id: mine?.id ?? crypto.randomUUID(), createdAt: mine?.createdAt ?? Date.now(),
      docs, links: mine?.links.filter((link) => docs.some((doc) => doc.id === link.from) && docs.some((doc) => doc.id === link.to)) ?? [],
      brief: {
        client: { name: user.name, email: user.email, phone: "", location: "" },
        employer: mine?.brief.employer ?? { name: "", address: "" },
        employment: mine?.brief.employment ?? { position: "", startDate: "", salary: "", contract: "" },
        issue: { category, title: title.trim(), summary: summary.trim() },
        timeline: mine?.brief.timeline ?? [], amount: mine?.brief.amount ?? "",
        wants: mine?.brief.wants ?? "", openQuestions: mine?.brief.openQuestions ?? [],
        basedOn: { chats: choices.filter((choice) => chatIds.includes(choice.id)).map((choice) => choice.title), documents: docs.length },
      },
    };
    setMine(built);
    setCases((prev) => [built, ...prev.filter((x) => x.id !== built.id)]);
    setEditing(false);
  };
  const showBuilder = !mine || editing;

  return (
    <div className="flex h-full flex-col">
      <PageHeader bell laws title={mine ? t(mine.brief.issue.title) : t("New case")} onBack={onBack} right={seg === "brief" && mine && !editing ? <button onClick={() => setEditing(true)} className="mr-1 rounded-full border border-line px-3 py-1.5 text-xs font-medium hover:border-accent">{t("Update")}</button> : undefined} />
      <div className="flex-1 overflow-y-auto px-4 pb-8 pt-4">
        <div className="mx-auto max-w-2xl space-y-5">
          {cases.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {cases.map((cs) => (
                <button
                  key={cs.id ?? cs.createdAt}
                  onClick={() => { setMine(cs); setEditing(false); }}
                  className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium ${mine?.id === cs.id ? "border-accent bg-accent text-accent-fg" : "border-line bg-surface text-muted hover:text-fg"}`}
                >
                  {t(cs.brief.issue.category)} · {t(cs.brief.issue.title).slice(0, 26)}…
                </button>
              ))}
              <button
                onClick={() => { setMine(null); setEditing(true); }}
                className="shrink-0 rounded-full border border-dashed border-line px-3 py-1.5 text-xs font-medium text-accent hover:border-accent"
              >
                + {t("New case")}
              </button>
            </div>
          )}
          <Steps docs={library.length} built={!!mine} talked={consults.length > 0} />
          <Segmented<Seg> label={t("Case sections")} value={seg} onChange={setSeg} options={[{ id: "brief", label: "Brief" }, { id: "vault", label: "Documents" }, { id: "talks", label: consults.length ? t("Lawyers ({n})", { n: consults.length }) : t("Lawyers") }]} />

          {seg === "brief" && (showBuilder ? (
            <>
              <div>
                <p className="eyebrow">{t("Step 2")}</p>
                <h2 className="mt-1 font-display text-2xl font-medium leading-tight">{t("Describe your case")}</h2>
                <p className="mt-2 text-sm text-muted">{t("Save a private summary and choose which supporting materials belong to this case.")}</p>
              </div>
              <label className="block text-sm font-medium">{t("Case name")}<input className="mt-1 w-full rounded-xl border border-line bg-surface p-3" value={title} maxLength={90} onChange={(event) => setTitle(event.target.value)} /></label>
              <label className="block text-sm font-medium">{t("Short summary")}<textarea className="mt-1 w-full rounded-xl border border-line bg-surface p-3" rows={4} maxLength={1200} value={summary} onChange={(event) => setSummary(event.target.value)} /></label>
              <label className="block text-sm font-medium">{t("Practice area")}
                <select className="mt-1 w-full rounded-xl border border-line bg-surface p-3" value={category} onChange={(event) => setCategory(event.target.value)}>
                  {[...new Set([...AREAS.slice(1), category])].map((area) => <option key={area} value={area}>{t(area)}</option>)}
                </select>
              </label>
              <CaseBuilder chatIds={chatIds} docIds={docIds} onChats={setChatIds} onDocs={setDocIds} />
              <button onClick={() => requireAuth(build)} disabled={!title.trim() || !summary.trim()} className="w-full rounded-xl bg-accent py-3.5 font-semibold text-accent-fg shadow-sm disabled:opacity-40">{t("Save case")}</button>
            </>
          ) : (
            <>
              <CaseView c={mine!} />
              <button onClick={() => onFindLawyer(mine?.id)} className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-3.5 font-semibold text-accent-fg shadow-sm">{t("Find a lawyer to share it with")} <ArrowRight size={17} /></button>
            </>
          ))}

          {seg === "vault" && <VaultPanel />}

          {seg === "talks" && (
            <ul className="space-y-2">
              {consults.map((c) => {
                const l = find(c.lawyerId) ?? all[0];
                const st = c.status ?? "pending";
                return (
                  <li key={c.id}>
                    <button onClick={() => requireAuth(() => onOpenConsult(c.id))} className="card flex w-full items-center gap-3 rounded-2xl p-4 text-left hover:border-accent">
                      <Avatar name={l.name} size={42} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{l.name}</span>
                        <span className="block text-xs text-muted">{c.slot} · {st === "pending" ? t("Waiting for the lawyer") : st === "accepted" ? t("Accepted") : st === "done" ? t("Completed") : t("Declined")}</span>
                      </span>
                      <MessageCircle size={18} className="text-muted" />
                    </button>
                  </li>
                );
              })}
              {consults.length === 0 && (
                <li className="card rounded-2xl p-8 text-center">
                  <Scale size={24} className="mx-auto text-accent" />
                  <p className="mt-2 font-display text-lg font-semibold">{t("No consultations yet")}</p>
                  <p className="mt-1 text-sm text-muted">{t("Share your brief with a verified lawyer and the conversation will appear here.")}</p>
                  <button onClick={() => onFindLawyer()} className="mt-4 inline-flex items-center gap-2 rounded-xl border border-line px-4 py-2.5 text-sm font-medium hover:border-accent"><FolderOpen size={16} />{t("Find a lawyer")}</button>
                </li>
              )}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
