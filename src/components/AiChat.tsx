"use client";

import { useAccountStored } from "@/lib/account-store";
import { SkyArt } from "./SkyArt";
import { useCallback, useEffect, useRef, useState } from "react";
import { BookMarked, CalendarDays, Clock, DoorOpen, FileText, Hourglass, Lock, Newspaper, SquarePen, Wallet } from "lucide-react";
import { streamAnswer } from "@/lib/assistant";
import { useAuth } from "@/lib/auth";
import { limitFor, today, usePlan, usePlans } from "@/lib/plan";
import { useUi } from "@/lib/ui";
import { createSession, KIND_LABEL, maskText, restoreText, type PiiKind } from "@/lib/pii";
import { useStored, type SavedChat } from "@/lib/store";
import { pushNotif } from "@/lib/notify";
import type { ChatMessage, Source } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import { LangSwitch } from "./LangSwitch";
import { Composer } from "./Composer";
import { HistoryPanel } from "./HistoryPanel";
import { BellButton } from "./Bell";
import { Segmented } from "./Chips";
import { Wordmark } from "./Logo";
import { AssistantMessage, UserMessage } from "./Message";
import { SourcesSheet } from "./SourcesSheet";

type Persona = "employee" | "employer";
const SUGGESTIONS: Record<Persona, { text: string; hint: string; icon: typeof Wallet }[]> = {
  employee: [
    { text: "My employer has not paid my salary", hint: "Unpaid wages", icon: Wallet },
    { text: "I was dismissed from my job", hint: "Termination", icon: DoorOpen },
    { text: "How is overtime pay worked out?", hint: "Hours and overtime", icon: Hourglass },
    { text: "How much annual leave should I get?", hint: "Leave", icon: CalendarDays },
  ],
  employer: [
    { text: "How do I calculate overtime pay for my staff?", hint: "Hours and overtime", icon: Hourglass },
    { text: "Can I terminate an employee during probation?", hint: "Termination", icon: DoorOpen },
    { text: "What must an employment contract include?", hint: "Contracts", icon: FileText },
    { text: "How much annual leave must I give?", hint: "Leave", icon: CalendarDays },
  ],
};
const FOLLOW_UPS = ["What documents should I prepare?", "What are the time limits?", "Explain in simpler words"];

let counter = 0;
const uid = () => `m${Date.now()}-${counter++}`;

export function AiChat({
  onTalkToLawyer,
  onOpenCase,
}: {
  onTalkToLawyer: () => void;
  onOpenCase: () => void;
}) {
  const { t } = useI18n();
  const { user } = useAuth();
  const { openPlans, openLaws } = useUi();
  const { state: planState, used, setUsage } = usePlan();
  const { plans } = usePlans();
  const limit = limitFor(!!user, planState.plan, plans);
  const left = limit === null ? null : Math.max(0, limit - used);
  const [, setChats] = useAccountStored<SavedChat[]>("mlk-chats", []);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatId, setChatId] = useState("");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [persona, setPersona] = useStored<Persona>("mlk-persona", "employee");
  const [hist, setHist] = useState(false);
  const [sources, setSources] = useState<Source[] | null>(null);
  const pii = useRef(createSession());
  const maskedMessages = useRef(new Map<string, string>());
  const abort = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages]);

  // Signed-in users keep their AI chats. Guests are never saved.
  useEffect(() => {
    if (!user || busy || messages.length === 0 || !chatId) return;
    const saved = messages.map((message) => ({
      ...message,
      text: maskedMessages.current.get(message.id) ?? maskText(message.text, pii.current).masked,
    }));
    const title = saved.find((m) => m.role === "user")?.text.slice(0, 60) ?? "Chat";
    setChats((prev) => [{ id: chatId, title, persona, updated: Date.now(), messages: saved }, ...prev.filter((c) => c.id !== chatId)].slice(0, 30));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busy, user]);

  const newChat = useCallback(() => {
    abort.current?.abort();
    setMessages([]);
    setInput("");
    setBusy(false);
    setChatId("");
    pii.current = createSession();
    maskedMessages.current.clear();
  }, []);

  const send = useCallback(async (raw: string) => {
    const text = raw.trim();
    if (!text) return;
    if (left !== null && left <= 0) { openPlans(); return; }
    setUsage({ date: today(), count: used + 1 });
    if (user && limit !== null && limit - used - 1 <= 1) {
      const r = limit - used - 1;
      pushNotif({ id: `plan-${today()}-${r}`, to: user.email, kind: "plan", title: r <= 0 ? "You have used all your questions for today" : "1 question left today", body: r <= 0 ? "Your daily limit resets tomorrow. A plan removes the daily limit." : "A plan removes the daily limit if you need more." });
    }
    const { masked, found } = maskText(text, pii.current);
    const counts = new Map<PiiKind, number>();
    found.forEach((k) => counts.set(k, (counts.get(k) ?? 0) + 1));
    const summary = [...counts].map(([kind, count]) => ({ kind, label: KIND_LABEL[kind], count }));
    const botId = uid();
    setChatId((id) => id || `chat${Date.now()}`);
    const userId = uid();
    maskedMessages.current.set(userId, masked);
    setMessages((m) => [...m, { id: userId, role: "user", text, masked: summary }, { id: botId, role: "assistant", text: "", streaming: true }]);
    setInput("");
    setBusy(true);
    const ctrl = new AbortController();
    abort.current = ctrl;
    let acc = "";
    try {
      for await (const ev of streamAnswer(masked, ctrl.signal, persona, messages.filter(m => m.role === "user").map(m => maskedMessages.current.get(m.id) ?? m.text))) {
        if (ev.type === "text") {
          acc += ev.text;
          maskedMessages.current.set(botId, acc);
          const shown = restoreText(acc, pii.current);
          setMessages((m) => m.map((x) => (x.id === botId ? { ...x, text: shown } : x)));
        } else {
          setMessages((m) => m.map((x) => (x.id === botId ? { ...x, sources: ev.sources } : x)));
        }
      }
    } finally {
      setMessages((m) => m.map((x) => (x.id === botId ? { ...x, streaming: false } : x)));
      setBusy(false);
    }
  }, [left, used, openPlans, setUsage, user, limit, persona, messages]);

  const empty = messages.length === 0;

  return (
    <div className="relative flex h-full min-w-0 flex-col">
      <header className="flex h-14 shrink-0 items-center justify-between glass border-b border-line/60 px-2 pt-[env(safe-area-inset-top)] sm:px-4">
        <div className="flex items-center gap-1">
          <button onClick={() => setHist(true)} aria-label={t("Chat history")} className="flex h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-user hover:text-fg"><Clock size={19} /></button>
          <span className="lg:hidden"><Wordmark size={19} /></span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="hidden sm:block lg:hidden"><LangSwitch /></span>
          {left !== null && (
            <button onClick={openPlans} className="whitespace-nowrap rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-muted hover:border-accent hover:text-fg">
              <span className="sm:hidden"><span className="text-fg">{left}</span> {t("left")}</span><span className="hidden sm:inline">{t(left === 1 ? "{n} free question left" : "{n} free questions left", { n: left })}</span>
            </button>
          )}
          <BellButton />
          <button onClick={openLaws} className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-2.5 py-1.5 text-xs font-medium hover:border-accent" aria-label={t("Law updates")}>
            <Newspaper size={14} className="text-gold" />
            <span>{t("Laws")}</span>
          </button>
          <button onClick={newChat} aria-label={t("New chat")} className="flex h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-user hover:text-fg"><SquarePen size={19} /></button>
        </div>
      </header>

      {empty ? (
        <div className="flex-1 overflow-y-auto">
          <div className="relative mx-auto flex min-h-full w-full max-w-3xl flex-col justify-center px-5 py-8">
            <SkyArt className="pointer-events-none absolute right-2 top-4 w-44 text-accent opacity-80 sm:right-4 sm:top-10 sm:w-64" />
            <div className="mb-4 sm:hidden"><LangSwitch /></div>
            <p className="eyebrow">{t("Employment law · Peninsular Malaysia")}</p>
            <h1 className="mt-3 font-display text-[40px] font-medium leading-[1.05] sm:text-6xl">
              {t("Know where you [stand] at work.").split(/\[|\]/).map((p, i) => (i % 2 ? <span key={i} className="italic text-gold">{p}</span> : p))}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted">
              {t("Plain-language answers on pay, leave, working hours and termination, with the law behind them. When it gets serious, bring a verified lawyer in.")}
            </p>
            <div className="mt-6 flex items-center gap-3">
              <span className="text-sm text-muted">{t("I am")}</span>
              <Segmented<Persona> label={t("I am an")} value={persona} onChange={setPersona} options={[{ id: "employee", label: "An employee" }, { id: "employer", label: "An employer" }]} />
            </div>
            <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
              {SUGGESTIONS[persona].map(({ text, hint, icon: Icon }) => (
                <button key={text} onClick={() => send(text)} className="card group flex items-start gap-3 rounded-2xl p-4 text-left hover:border-accent">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent"><Icon size={18} /></span>
                  <span className="min-w-0">
                    <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted">{t(hint)}</span>
                    <span className="mt-0.5 block text-[15px] font-medium leading-snug">{t(text)}</span>
                  </span>
                </button>
              ))}
            </div>
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted">
              <li className="flex items-center gap-1.5"><Lock size={13} className="text-gold" />{t("Personal details hidden from the AI")}</li>
              <li className="flex items-center gap-1.5"><BookMarked size={13} className="text-gold" />{t("Answers cite the Acts")}</li>
            </ul>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-7 px-4 py-6">
            {messages.map((m) =>
              m.role === "user" ? (
                <UserMessage key={m.id} m={m} />
              ) : (
                <AssistantMessage key={m.id} m={m} onShowSources={setSources} onTalkToLawyer={onTalkToLawyer} onCase={onOpenCase} />
              ),
            )}
            {!busy && messages[messages.length - 1]?.role === "assistant" && messages[messages.length - 1].text && (
              <div className="flex flex-wrap gap-2 pl-10" aria-label={t("Suggested follow-up questions")}>
                {FOLLOW_UPS.map((f) => <button key={f} onClick={() => send(f)} className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm text-muted hover:border-accent hover:text-fg">{t(f)}</button>)}
              </div>
            )}
            <div ref={endRef} />
          </div>
        </div>
      )}

      <Composer value={input} onChange={setInput} onSend={() => send(input)} onStop={() => abort.current?.abort()} busy={busy} />
      {hist && <HistoryPanel mode="ai" onClose={() => setHist(false)} onOpenChat={(c) => { abort.current?.abort(); setPersona(c.persona ?? "employee"); setMessages(c.messages); setChatId(c.id); pii.current = createSession(); }} />}
      {sources && <SourcesSheet sources={sources} onClose={() => setSources(null)} />}
    </div>
  );
}
