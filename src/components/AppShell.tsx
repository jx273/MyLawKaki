"use client";

import { isConfirmed, roomStartsAt } from "@/lib/appointments";
import { useAccountStored } from "@/lib/account-store";
import { useState } from "react";
import { flushSync } from "react-dom";
import { AuthProvider, useAuth } from "@/lib/auth";
import type { CaseFile } from "@/lib/case";
import { I18nProvider } from "@/lib/i18n";
import { UiProvider, useUi } from "@/lib/ui";
import { useStored, type Consult } from "@/lib/store";
import { AccountTab } from "./AccountTab";
import { AiChat } from "./AiChat";
import { AuthSheet } from "./AuthSheet";
import { PlanSheet } from "./PlanSheet";
import { BookFlow } from "./BookFlow";
import { BottomNav, type Tab } from "./BottomNav";
import { UpdatesTab } from "./UpdatesTab";
import { CaseTab } from "./CaseTab";
import { ConsultationsTab } from "./ConsultationsTab";
import { NotifySheet } from "./NotifySheet";
import { LawyerChat } from "./LawyerChat";
import { LawyerDetail } from "./LawyerDetail";
import { LawyersList, type LawyerView } from "./LawyersTab";
import { LawyerApp } from "./LawyerApp";
import { AdminApp } from "./AdminApp";

function UserApp() {
  const { requireAuth, user } = useAuth();
  const { notifOpen, closeNotifs, openPlans, lawsOpen, openLaws, closeLaws, toast } = useUi();
  const [tab, setTabRaw] = useState<Tab>("ai");
  const setTab = (t: Tab) => {
    closeLaws();
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (doc.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) doc.startViewTransition(() => flushSync(() => setTabRaw(t)));
    else setTabRaw(t);
  };
  const [acct, setAcct] = useState<"main" | "notify" | "pay">("main");
  const [acctKey, setAcctKey] = useState(0);
  const [lv, setLv] = useState<LawyerView>({ name: "list" });
  const [targetCaseId, setTargetCaseId] = useState<string | undefined>(undefined);
  const [chatReturnTab, setChatReturnTab] = useState<Tab>("consults");
  const [consults, setConsults] = useStored<Consult[]>("mlk-consults", []);
  const [cases] = useAccountStored<CaseFile[]>("mlk-cases", []);
  const [myCase, setMyCase] = useAccountStored<CaseFile | null>("mlk-mycase", null);

  const targetCaseTitle = targetCaseId
    ? (cases.find((c) => c.id === targetCaseId)?.brief.issue.title ?? (myCase?.id === targetCaseId ? myCase.brief.issue.title : undefined))
    : undefined;

  const goLawyers = (caseId?: string) => {
    setTargetCaseId(caseId);
    setLv({ name: "list" });
    setTab("lawyers");
  };
  const openConsult = (id: string, returnTo: Tab = "consults") => {
    setChatReturnTab(returnTo);
    setLv({ name: "chat", id });
    setTab("lawyers");
  };
  const openNotifSettings = () => { closeLaws(); setAcct("notify"); setAcctKey((k) => k + 1); setTab("account"); };
  const consult = (id: string) => consults.find((c) => c.id === id && c.client?.email === user?.email);

  const pendingApprovals = consults.filter((c) => (!!user && c.client?.email === user.email) && c.status === "accepted" && c.applicationMode === "summary_first" && !c.approached).length;

  return (
    <div className="flex h-dvh bg-sky text-fg">
      <BottomNavSlot tab={tab} onChange={setTab} badges={{ consults: pendingApprovals }}>
        <div className="relative min-h-0 flex-1">
          <section className={`absolute inset-0 ${tab === "ai" && !lawsOpen ? "" : "hidden"}`}>
            <AiChat key={user?.email ?? "guest"} onTalkToLawyer={() => goLawyers()} onOpenCase={() => setTab("consults")} />
          </section>

          <section className={`absolute inset-0 ${tab === "case" && !lawsOpen ? "tab-in" : "hidden"}`}>
            <CaseTab key={myCase?.id ?? "new"} onBack={() => setTab("consults")} onFindLawyer={goLawyers} onOpenConsult={(id) => openConsult(id, "case")} />
          </section>

          <section className={`absolute inset-0 ${tab === "lawyers" && !lawsOpen ? "tab-in" : "hidden"}`}>
            {lv.name === "list" && (
              <LawyersList
                onOpen={(id) => setLv({ name: "detail", id })}
                onApplyMultiple={(ids) => requireAuth(() => setLv({ name: "apply", ids }))}
                targetCaseTitle={targetCaseTitle}
                targetCaseCategory={targetCaseId ? (cases.find((c) => c.id === targetCaseId) ?? (myCase?.id === targetCaseId ? myCase : undefined))?.brief.issue.category : undefined}
                contactedIds={targetCaseId ? consults.filter((c) => c.client?.email === user?.email && c.caseId === targetCaseId && (c.status === "pending" || c.status === "accepted")).map((c) => c.lawyerId) : []}
                onClearTargetCase={() => setTargetCaseId(undefined)}
              />
            )}
            {lv.name === "detail" && (
              <LawyerDetail
                id={lv.id}
                onBack={() => setLv({ name: "list" })}
                onConsult={() => requireAuth(() => setLv({ name: "book", id: lv.id }))}
              />
            )}
            {(lv.name === "book" || lv.name === "apply") && (
              <BookFlow
                ids={lv.name === "book" ? [lv.id] : lv.ids}
                initialCaseId={targetCaseId}
                onBack={() => setLv(lv.name === "book" ? { name: "detail", id: lv.id } : { name: "list" })}
                onSend={(requests) => {
                  setConsults((current) => [...requests, ...current]);
                  setTargetCaseId(undefined);
                  setLv({ name: "list" });
                  setTab("consults");
                  toast("Summary sent for screening");
                }}
              />
            )}
            {lv.name === "chat" && consult(lv.id) && (
              <LawyerChat
                key={lv.id}
                consult={consult(lv.id)!}
                onChange={(next) => {
                  const previous = consult(lv.id);
                  if (!previous) return;
                  const changed = Object.fromEntries(Object.entries(next).filter(([key, value]) => value !== previous[key as keyof Consult]));
                  const addedMessages = next.messages.filter((message) => !previous.messages.some((old) => old.id === message.id));
                  delete changed.messages;
                  setConsults((items) => items.map((item) => {
                    if (item.id !== next.id || item.client?.email !== user?.email || item.status !== previous.status || item.at !== previous.at) return item;
                    if ("screeningQuestion" in changed && item.screeningQuestion !== previous.screeningQuestion) return item;
                    if (["caseFile", "contactShared", "workShared", "scheduleProposal"].some((key) => key in changed) && !isConfirmed(item)) return item;
                    if ("scheduleProposal" in changed && (roomStartsAt(item) ?? 0) <= Date.now()) return item;
                    return { ...item, ...changed, messages: [...item.messages, ...addedMessages] };
                  }));
                }}
                onBack={() => {
                  setLv({ name: "list" });
                  setTab(chatReturnTab);
                }}
                onFindOtherLawyer={(cid) => goLawyers(cid)}
              />
            )}
          </section>

          <section className={`absolute inset-0 ${tab === "consults" && !lawsOpen ? "tab-in" : "hidden"}`}>
            <ConsultationsTab
              onOpenConsult={(id) => openConsult(id, "consults")}
              onFindLawyer={goLawyers}
              onOpenCase={(id) => {
                const chosen = cases.find((item) => item.id === id) ?? (myCase?.id === id ? myCase : undefined);
                if (chosen) setMyCase(chosen);
                setTab("case");
              }}
              onNewCase={() => {
                setMyCase(null);
                setTab("case");
              }}
            />
          </section>

          <section className={`absolute inset-0 ${tab === "account" && !lawsOpen ? "tab-in" : "hidden"}`}>
            <AccountTab key={acctKey} initialView={acct} onViewChange={setAcct} />
          </section>

          {lawsOpen && (
            <section className="tab-in absolute inset-0 z-20 bg-bg">
              <UpdatesTab onCustomise={openNotifSettings} onBack={closeLaws} />
            </section>
          )}
        </div>
      </BottomNavSlot>
      <AuthSheet />
      <PlanSheet />
      {notifOpen && (
        <NotifySheet
          onClose={closeNotifs}
          onSettings={openNotifSettings}
          onGo={(k) => (k === "law" ? openLaws() : k === "plan" ? openPlans() : setTab("consults"))}
        />
      )}
    </div>
  );
}

/** Left rail on desktop, bottom bar on phones. */
function BottomNavSlot({ tab, onChange, badges, children }: { tab: Tab; onChange: (t: Tab) => void; badges: Record<string, number>; children: React.ReactNode }) {
  return (
    <>
      <div className="hidden lg:flex"><BottomNav tab={tab} onChange={onChange} badges={badges} /></div>
      <div className="flex min-w-0 flex-1 flex-col">
        {children}
        <div className="lg:hidden"><BottomNav tab={tab} onChange={onChange} badges={badges} /></div>
      </div>
    </>
  );
}

function Root() {
  const { user } = useAuth();
  if (user?.role === "lawyer") return <LawyerApp />;
  if (user?.role === "admin") return <AdminApp />;
  return <UserApp />;
}

export function AppShell() {
  return (
    <I18nProvider>
      <AuthProvider>
        <UiProvider>
          <Root />
        </UiProvider>
      </AuthProvider>
    </I18nProvider>
  );
}
