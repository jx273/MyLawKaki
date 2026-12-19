"use client";

import { useAccountStored } from "@/lib/account-store";
import { MessageCircle, Scale } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useDirectory } from "@/lib/directory";
import { type SavedChat } from "@/lib/store";
import { useMyConsults } from "@/lib/myconsults";
import { useI18n } from "@/lib/i18n";
import { Avatar, PageHeader } from "./LawyersTab";

/** History for one area only: either your AI chats or your lawyer consultations. */
export function HistoryPanel({ mode, onClose, onOpenChat, onOpenConsult }: { mode: "ai" | "lawyer"; onClose: () => void; onOpenChat?: (c: SavedChat) => void; onOpenConsult?: (id: string) => void }) {
  const { t, locale } = useI18n();
  const { user, requireAuth } = useAuth();
  const { find, all } = useDirectory();
  const [chats] = useAccountStored<SavedChat[]>("mlk-chats", []);
  const consults = useMyConsults();
  const title = mode === "ai" ? "AI chat history" : "My consultations";

  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-bg">
      <PageHeader title={t(title)} onBack={onClose} />
      <div className="flex-1 overflow-y-auto px-4 pb-6">
        {!user ? (
          <div className="mx-auto mt-16 max-w-xs text-center">
            <h2 className="font-display text-xl font-semibold">{t("Sign in to keep your history")}</h2>
            <p className="mt-2 text-sm text-muted">{t(mode === "ai" ? "Guests are not saved. With an account you can come back to your AI chats." : "Guests are not saved. With an account you can come back to your lawyer consultations.")}</p>
            <button onClick={() => requireAuth(() => {})} className="mt-5 rounded-2xl bg-accent px-6 py-3 font-semibold text-accent-fg">{t("Sign in or create account")}</button>
          </div>
        ) : (
          <ul className="mx-auto max-w-2xl space-y-2">
            {mode === "ai" && chats.map((c) => (
              <li key={c.id}><button onClick={() => { onOpenChat?.(c); onClose(); }} className="flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-4 text-left"><MessageCircle size={20} className="shrink-0 text-accent" /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{c.title}</span><span className="text-xs text-muted">{new Date(c.updated).toLocaleString(locale)}</span></span></button></li>
            ))}
            {mode === "lawyer" && consults.map((c) => {
              const l = find(c.lawyerId) ?? all[0];
              return <li key={c.id}><button onClick={() => { onOpenConsult?.(c.id); onClose(); }} className="flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-4 text-left"><Avatar name={l.name} size={40} /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{l.name}</span><span className="text-xs text-muted">{t("{slot} · {n} messages", { slot: t(c.slot), n: c.messages.length })}</span></span></button></li>;
            })}
            {((mode === "ai" && chats.length === 0) || (mode === "lawyer" && consults.length === 0)) && (
              <li className="py-12 text-center text-sm text-muted"><Scale size={22} className="mx-auto mb-2" />{t(mode === "ai" ? "Your AI chats will appear here." : "Your lawyer consultations will appear here.")}</li>
            )}
          </ul>
        )}
      </div>
    </div>
  );
}
