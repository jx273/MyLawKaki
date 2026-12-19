"use client";

import { useState } from "react";
import { ArrowRight, BookMarked, Check, Copy, FolderOpen, Lock } from "lucide-react";
import type { ChatMessage, Source } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import { translateReply } from "@/lib/assistant";
import { Logo } from "./Logo";

function inline(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={i} className="font-semibold">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <span key={i}>{part}</span>
    ),
  );
}

function Rich({ text }: { text: string }) {
  const blocks: React.ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (!list.length) return;
    blocks.push(
      <ul key={`ul${blocks.length}`} className="my-2 list-disc space-y-1.5 pl-5 marker:text-gold">
        {list.map((l, i) => (
          <li key={i}>{inline(l)}</li>
        ))}
      </ul>,
    );
    list = [];
  };
  for (const line of text.split("\n")) {
    if (line.startsWith("- ")) list.push(line.slice(2));
    else {
      flush();
      if (line.trim()) blocks.push(<p key={`p${blocks.length}`} className="my-2">{inline(line)}</p>);
    }
  }
  flush();
  return <>{blocks}</>;
}

export function UserMessage({ m }: { m: ChatMessage }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const total = m.masked?.reduce((n, x) => n + x.count, 0) ?? 0;
  return (
    <div className="pop flex flex-col items-end gap-1.5">
      <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-accent px-4 py-2.5 text-[15px] leading-relaxed text-accent-fg sm:max-w-[75%]">
        {m.text}
      </div>
      {total > 0 && (
        <button
          onClick={() => setOpen((o) => !o)}
          className="flex items-center gap-1.5 rounded-full bg-gold-soft px-2.5 py-1 text-xs text-gold"
          aria-expanded={open}
        >
          <Lock size={12} />
          {t(total === 1 ? "{n} personal detail hidden before sending to AI" : "{n} personal details hidden before sending to AI", { n: total })}
        </button>
      )}
      {open && (
        <p className="max-w-[85%] text-right text-xs text-muted">
          {t("Hidden: {items}. The AI only saw placeholders such as [PHONE_001].", { items: m.masked!.map((x) => t(`{n} ${x.label}${x.count > 1 ? "s" : ""}`, { n: x.count })).join(", ") })}
        </p>
      )}
    </div>
  );
}

export function AssistantMessage({
  m,
  onShowSources,
  onTalkToLawyer,
  onCase,
}: {
  m: ChatMessage;
  onShowSources: (s: Source[]) => void;
  onTalkToLawyer: () => void;
  onCase: () => void;
}) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(m.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };
  const waiting = m.streaming && !m.text;
  return (
    <div className="pop flex gap-3">
      <div className="pt-0.5">
        <Logo size={28} />
      </div>
      <div className="min-w-0 flex-1 text-[15px] leading-relaxed">
        {waiting ? (
          <div className="flex h-7 items-center gap-1.5" aria-label={t("MyLawKaki is typing")}>
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="h-2 w-2 rounded-full bg-muted"
                style={{ animation: `pulse-dot 1s ${i * 0.15}s infinite` }}
              />
            ))}
          </div>
        ) : (
          <Rich text={m.role === "assistant" ? translateReply(m.text, t) : m.text} />
        )}
        {!m.streaming && m.sources && m.sources.length > 0 && (
          <button
            onClick={() => onShowSources(m.sources!)}
            className="mt-2 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium hover:border-accent"
          >
            <BookMarked size={13} className="text-gold" />
            {t("Sources")}
            <span className="rounded-full bg-accent-soft px-1.5 text-accent">{m.sources.length}</span>
          </button>
        )}
        {!m.streaming && m.sources && m.sources.length > 0 && (
          <div className="card pop mt-4 rounded-2xl p-4">
            <p className="font-display text-base font-semibold">{t("Want this checked by a person?")}</p>
            <p className="mt-1 text-sm text-muted">{t("Turn this chat into a case file and share it with a verified lawyer, so you do not have to explain it again.")}</p>
            <p className="mt-2 text-xs text-muted"><span className="font-semibold text-fg">{t("Why a lawyer?")}</span> {t("The AI gives general information. A lawyer checks your documents, the time limits and the exact amount you can claim.")}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button onClick={onTalkToLawyer} className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-sm font-semibold text-accent-fg hover:opacity-90">{t("Find a lawyer")} <ArrowRight size={15} /></button>
              <button onClick={onCase} className="inline-flex items-center gap-1.5 rounded-xl border border-line px-3.5 py-2 text-sm font-medium hover:border-accent"><FolderOpen size={15} />{t("Build case file")}</button>
            </div>
          </div>
        )}
        {!m.streaming && m.text && (
          <div className="mt-2 flex items-center gap-1 text-muted">
            <IconBtn label={t("Copy answer")} onClick={copy}>
              {copied ? <Check size={16} /> : <Copy size={16} />}
            </IconBtn>
          </div>
        )}
      </div>
    </div>
  );
}

function IconBtn({
  label,
  onClick,
  active,
  children,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={`flex h-9 w-9 items-center justify-center rounded-full hover:bg-user ${active ? "bg-accent-soft text-accent" : ""}`}
    >
      {children}
    </button>
  );
}
