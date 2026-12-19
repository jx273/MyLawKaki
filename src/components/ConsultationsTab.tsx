"use client";

import { appointmentLabel, canBookScreening, roomStartsAt, isConfirmed, isFunded } from "@/lib/appointments";
import { useAccountStored } from "@/lib/account-store";
import { useMemo, useState } from "react";
import { ArrowRight, Briefcase, Calendar, CheckCircle2, EyeOff, FolderOpen, MapPin, MessageCircle, Scale, Shield, Star, UserPlus, Video } from "lucide-react";
import { useAuth } from "@/lib/auth";
import type { CaseFile } from "@/lib/case";
import { useDirectory } from "@/lib/directory";
import { useI18n } from "@/lib/i18n";
import { useMyConsults } from "@/lib/myconsults";
import { type Consult } from "@/lib/store";
import { Pill, Segmented } from "./Chips";
import { Avatar, PageHeader } from "./LawyersTab";

type GroupMode = "case" | "lawyer";
type CaseSort = "recent" | "lawyers" | "approved";
type LawyerSort = "recent" | "name" | "approved";

type CaseGroup = {
  id: string;
  title: string;
  category: string;
  summary: string;
  createdAt: number;
  caseFile?: CaseFile;
  consults: Consult[];
};

function consultStatusLabel(c: Consult) {
  const st = c.status ?? "pending";
  if (st === "withdrawn") return { text: "Withdrawn", tone: "plain" as const };
  if (st === "declined") return { text: "Declined", tone: "bad" as const };
  if (st === "done") return { text: "Completed", tone: "plain" as const };
  if (st === "accepted" && c.applicationMode === "summary_first" && !c.approached) {
    return { text: canBookScreening(c) ? "Video offered" : "Available to chat", tone: "ok" as const };
  }
  if (st === "accepted") return { text: isConfirmed(c) ? "Video booked" : "Available to chat", tone: "ok" as const };
  return { text: "Awaiting screening", tone: "wait" as const };
}

export function ConsultationsTab({
  onOpenConsult,
  onFindLawyer,
  onOpenCase,
  onNewCase,
}: {
  onOpenConsult: (id: string) => void;
  onFindLawyer: (caseId?: string) => void;
  onOpenCase: (id: string) => void;
  onNewCase: () => void;
}) {
  const { t, locale } = useI18n();
  const { user, requireAuth } = useAuth();
  const { find } = useDirectory();
  // A refund receipt has its own billing row, while the conversation stays open.
  const consults = useMyConsults().filter((c) => !(c.status === "withdrawn" && c.payment?.status === "refunded" && c.applicationMode === "summary_first"));
  const [cases] = useAccountStored<CaseFile[]>("mlk-cases", []);
  const [myCase] = useAccountStored<CaseFile | null>("mlk-mycase", null);
  const [mode, setMode] = useState<GroupMode>("case");
  const [caseSort, setCaseSort] = useState<CaseSort>("recent");
  const [lawyerSort, setLawyerSort] = useState<LawyerSort>("recent");

  const caseGroups = useMemo(() => {
    const map = new Map<string, CaseGroup>();
    const addCase = (cf: CaseFile) => {
      const id = cf.id ?? `case-${cf.createdAt}`;
      if (!map.has(id)) {
        map.set(id, {
          id,
          title: cf.brief.issue.title,
          category: cf.brief.issue.category,
          summary: cf.brief.issue.summary,
          createdAt: cf.createdAt,
          caseFile: cf,
          consults: [],
        });
      }
    };
    cases.forEach(addCase);
    if (myCase) addCase(myCase);

    consults.forEach((c) => {
      const cid = c.caseId ?? c.caseFile?.id ?? `consult-${c.id}`;
      const existing = map.get(cid);
      if (existing) {
        existing.consults.push(c);
        if (!existing.caseFile && c.caseFile) existing.caseFile = c.caseFile;
      } else {
        map.set(cid, {
          id: cid,
          title: c.caseTitle ?? c.caseFile?.brief.issue.title ?? c.note ?? t("General consultation"),
          category: c.caseFile?.brief.issue.category ?? c.topic ?? "General",
          summary: c.caseFile?.brief.issue.summary ?? c.note ?? "",
          createdAt: c.paidAt,
          caseFile: c.caseFile,
          consults: [c],
        });
      }
    });

    const groups = [...map.values()].map((g) => ({
      ...g,
      consults: [...g.consults].sort((a, b) => b.paidAt - a.paidAt),
    }));

    return groups.sort((a, b) => {
      if (caseSort === "lawyers") return new Set(b.consults.map((c) => c.lawyerId)).size - new Set(a.consults.map((c) => c.lawyerId)).size;
      if (caseSort === "approved") {
        const appA = a.consults.filter((c) => c.status === "accepted").length;
        const appB = b.consults.filter((c) => c.status === "accepted").length;
        if (appA !== appB) return appB - appA;
      }
      const lastA = Math.max(a.createdAt, ...a.consults.map((c) => c.paidAt));
      const lastB = Math.max(b.createdAt, ...b.consults.map((c) => c.paidAt));
      return lastB - lastA;
    });
  }, [cases, myCase, consults, caseSort, t]);

  const lawyerRows = useMemo(() => {
    const arr = [...consults];
    arr.sort((a, b) => {
      if (lawyerSort === "name") {
        const na = find(a.lawyerId)?.name ?? "";
        const nb = find(b.lawyerId)?.name ?? "";
        return na.localeCompare(nb);
      }
      if (lawyerSort === "approved") {
        const score = (c: Consult) => (c.status === "accepted" && !c.approached ? 3 : c.status === "accepted" ? 2 : c.status === "pending" ? 1 : 0);
        if (score(b) !== score(a)) return score(b) - score(a);
      }
      return b.paidAt - a.paidAt;
    });
    return arr;
  }, [consults, lawyerSort, find]);

  const lawyerGroups = new Map<string, Consult[]>();
  for (const row of lawyerRows) {
    const group = lawyerGroups.get(row.lawyerId) ?? [];
    group.push(row);
    lawyerGroups.set(row.lawyerId, group);
  }

  return (
    <div className="flex h-full flex-col">
      <PageHeader
        bell
        laws
        title="My cases"
        right={
          <button
            onClick={() => requireAuth(onNewCase)}
            className="mr-1 inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-accent-fg"
          >
            <UserPlus size={13} />
            <span>{t("New case")}</span>
          </button>
        }
      />
      <div className="flex-1 overflow-y-auto px-4 pb-8 pt-4">
        <div className="mx-auto max-w-3xl space-y-4">
          {!user ? (
            <div className="card mx-auto mt-10 max-w-sm rounded-2xl p-6 text-center">
              <Scale size={26} className="mx-auto text-accent" />
              <h2 className="mt-3 font-display text-xl font-semibold">{t("Sign in to view your cases")}</h2>
              <p className="mt-1.5 text-sm text-muted">{t("Track your summaries, free lawyer chats and optional video appointments.")}</p>
              <button onClick={() => requireAuth(() => {})} className="mt-4 w-full rounded-xl bg-accent py-3 text-sm font-semibold text-accent-fg">{t("Sign in or create account")}</button>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Segmented<GroupMode>
                  label="Group consultations"
                  value={mode}
                  onChange={setMode}
                  options={[
                    { id: "case", label: "By Case" },
                    { id: "lawyer", label: "By Lawyer" },
                  ]}
                />
                {mode === "case" ? (
                  <Segmented<CaseSort>
                    label="Sort cases"
                    value={caseSort}
                    onChange={setCaseSort}
                    options={[
                      { id: "recent", label: "Recent" },
                      { id: "lawyers", label: "Most lawyers" },
                      { id: "approved", label: "Available to chat" },
                    ]}
                  />
                ) : (
                  <Segmented<LawyerSort>
                    label="Sort lawyers"
                    value={lawyerSort}
                    onChange={setLawyerSort}
                    options={[
                      { id: "recent", label: "Recent" },
                      { id: "name", label: "Lawyer" },
                      { id: "approved", label: "Available to chat" },
                    ]}
                  />
                )}
              </div>

              {mode === "case" && (
                <div className="space-y-4">
                  {caseGroups.map((g) => {
                    const contactedCount = new Set(g.consults.map((c) => c.lawyerId)).size;
                    const approvedCount = new Set(g.consults.filter((c) => c.status === "accepted" && !isConfirmed(c)).map((c) => c.lawyerId)).size;
                    const bookedCount = g.consults.filter(isConfirmed).length;
                    const pendingCount = g.consults.filter((c) => (c.status ?? "pending") === "pending").length;
                    const doneCount = g.consults.filter((c) => c.status === "done").length;
                    const hasAnon = g.consults.some((c) => c.anonymous) || g.caseFile?.anonymous;
                    const hasHiddenWork = g.consults.some((c) => c.hideWorkDetails) || g.caseFile?.hideWorkDetails;
                    return (
                      <section key={g.id} className="card overflow-hidden rounded-3xl">
                        <div className="border-b border-line bg-surface p-5">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="eyebrow">{t(g.category)}</span>
                                <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-[11px] font-semibold text-accent">
                                  {t(contactedCount === 1 ? "Sent to {n} lawyer" : "Sent to {n} lawyers", { n: contactedCount })}
                                </span>
                                {hasAnon && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-gold-soft px-2 py-0.5 text-[11px] font-medium text-gold">
                                    <Shield size={11} />
                                    {t("Anonymous")}
                                  </span>
                                )}
                                {hasHiddenWork && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-user px-2 py-0.5 text-[11px] font-medium text-muted">
                                    <EyeOff size={11} />
                                    {t("Work details hidden")}
                                  </span>
                                )}
                              </div>
                              <h2 className="mt-1.5 font-display text-xl font-semibold leading-snug">{t(g.title)}</h2>
                              {g.summary && <p className="mt-1 line-clamp-2 text-sm text-muted">{t(g.summary)}</p>}
                            </div>
                          </div>
                          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
                            {approvedCount > 0 && <span className="font-medium text-accent">{t("{n} available to chat", { n: approvedCount })}</span>}
                            {pendingCount > 0 && <span>· {t("{n} awaiting review", { n: pendingCount })}</span>}
                            {bookedCount > 0 && <span>· {t("{n} booked", { n: bookedCount })}</span>}
                            {doneCount > 0 && <span>· {t("{n} completed", { n: doneCount })}</span>}
                            <div className="ml-auto flex flex-wrap gap-2">
                              <button
                                onClick={() => onOpenCase(g.id)}
                                className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-fg hover:border-accent"
                              >
                                <FolderOpen size={13} />
                                {t("Case brief")}
                              </button>
                              <button
                                onClick={() => onFindLawyer(g.id)}
                                className="inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-xs font-semibold text-accent-fg hover:opacity-90"
                              >
                                <UserPlus size={13} />
                                {t("Find other lawyer")}
                              </button>
                            </div>
                          </div>
                        </div>

                        <div className="divide-y divide-line bg-bg/35">
                          {g.consults.map((c) => {
                            const l = find(c.lawyerId) ?? { name: t("Lawyer unavailable"), firm: "" };
                            const st = consultStatusLabel(c);
                            const scheduled = isConfirmed(c) || (c.status === "done" && isFunded(c));
                            const inPerson = scheduled && c.meetingMode === "in_person";
                            const readyToApproach = c.status === "accepted" && c.applicationMode === "summary_first" && !c.approached;
                            return (
                              <div key={c.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                                <Avatar name={l.name} size={42} />
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <p className="truncate font-semibold">{l.name}</p>
                                    <Pill tone={st.tone}>{t(st.text)}</Pill>
                                  </div>
                                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-muted">
                                    <span>{l.firm}</span>
                                    {scheduled && c.at !== undefined && <span className="inline-flex items-center gap-1">
                                      <Calendar size={11} />{appointmentLabel(roomStartsAt(c)!, locale)} · MYT
                                    </span>}
                                    <span className="inline-flex items-center gap-1">
                                      {inPerson ? <MapPin size={11} /> : scheduled && <Video size={11} />}
                                      {inPerson ? (c.locationNote || t("Location to discuss")) : scheduled && c.meetingMode === "video" ? t("30-min Video") : t("Text enquiry")}
                                    </span>
                                    <span>· {c.messages.length} {t("msgs")}</span>
                                  </p>
                                  {c.feedback && (
                                    <p className="mt-1 inline-flex items-center gap-1 text-xs text-gold">
                                      <Star size={12} className="fill-current" />
                                      {c.feedback.stars}/5 · {t("Feedback sent")}
                                    </p>
                                  )}
                                </div>
                                <button
                                  onClick={() => onOpenConsult(c.id)}
                                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                                    readyToApproach
                                      ? "bg-gold text-bg shadow-sm"
                                      : "border border-line bg-surface text-fg hover:border-accent"
                                  }`}
                                >
                                  {readyToApproach ? (
                                    <>
                                      <CheckCircle2 size={14} />
                                      {t("Free chat")}
                                    </>
                                  ) : (
                                    <>
                                      <MessageCircle size={14} />
                                      {c.status === "done" && !c.feedback ? t("View / Rate") : t("Open")}
                                    </>
                                  )}
                                </button>
                              </div>
                            );
                          })}
                          {g.consults.length === 0 && (
                            <div className="flex items-center justify-between gap-3 px-5 py-4 text-sm text-muted">
                              <span>{t("No lawyers consulted for this case yet.")}</span>
                              <button onClick={() => onFindLawyer(g.id)} className="inline-flex items-center gap-1 font-semibold text-accent">
                                {t("Send to lawyers")} <ArrowRight size={14} />
                              </button>
                            </div>
                          )}
                        </div>
                      </section>
                    );
                  })}
                  {caseGroups.length === 0 && (
                    <div className="card rounded-2xl p-8 text-center">
                      <Briefcase size={24} className="mx-auto text-accent" />
                      <p className="mt-2 font-display text-lg font-semibold">{t("No cases or consultations yet")}</p>
                      <p className="mt-1 text-sm text-muted">{t("Build a case brief or send your summary to multiple lawyers.")}</p>
                      <button onClick={() => onFindLawyer()} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-fg">
                        {t("Find a lawyer")}
                      </button>
                    </div>
                  )}
                </div>
              )}

              {mode === "lawyer" && (
                <div className="space-y-2.5">
                  {[...lawyerGroups].map(([lawyerId, rows]) => {
                    const lawyer = find(lawyerId) ?? { name: t("Lawyer unavailable") };
                    return (
                      <section key={lawyerId} className="card overflow-hidden rounded-2xl">
                        <h2 className="flex items-center gap-3 border-b border-line p-3 font-semibold"><Avatar name={lawyer.name} size={36} />{lawyer.name}</h2>
                        {rows.map((request) => {
                          const status = consultStatusLabel(request);
                          const caseName = caseGroups.find((group) => group.id === request.caseId)?.title ?? request.caseTitle ?? "Case";
                          return <div key={request.id} className="flex items-center gap-2 border-b border-line p-3 last:border-none">
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium">{t(caseName)}</p>
                              <Pill tone={status.tone}>{t(status.text)}</Pill>
                            </div>
                            <button onClick={() => onOpenConsult(request.id)} className="rounded-xl border border-line px-3 py-2 text-sm font-medium">{t("Open")}</button>
                          </div>;
                        })}
                      </section>
                    );
                  })}
                  {lawyerRows.length === 0 && (
                    <div className="card rounded-2xl p-8 text-center text-sm text-muted">
                      {t("No lawyer consultations yet.")}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
