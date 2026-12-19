"use client";

import { useAccountStored } from "@/lib/account-store";
import { useRef } from "react";
import { useState } from "react";
import { FilePlus2, Lock } from "lucide-react";
import { encryptAndStore } from "@/lib/vault";
import { DISMISSAL_CHAT, DISMISSAL_DOCS, guessKind, KIND_LABEL, SAMPLE_CHAT, SAMPLE_DOCS, type CaseDoc } from "@/lib/case";
import { type SavedChat } from "@/lib/store";
import { useI18n } from "@/lib/i18n";

export function useDocLibrary() {
  return useAccountStored<CaseDoc[]>("mlk-docs", [...SAMPLE_DOCS, ...DISMISSAL_DOCS]);
}
export function useChatChoices() {
  const [chats] = useAccountStored<SavedChat[]>("mlk-chats", []);
  return [SAMPLE_CHAT, DISMISSAL_CHAT, ...chats.map((c) => ({ id: c.id, title: c.title }))];
}

/** Encrypts a chosen file in the browser, then adds it to the document library. */
export function useUploadDoc() {
  const { t, locale } = useI18n();
  const [, setDocs] = useDocLibrary();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const upload = async (f: File): Promise<string | null> => {
    setBusy(true);
    setError("");
    try {
      const enc = await encryptAndStore(f);
      const kind = guessKind(f.name);
      const id = `u${enc.fileId}`;
      setDocs((p) => [...p, { id, name: f.name.replace(/\.[^.]+$/, ""), kind, date: new Date(f.lastModified).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" }), summary: `Uploaded ${KIND_LABEL[kind].toLowerCase()}. Demo analysis only.`, facts: ["The full system reads the facts from this file.", `File: ${f.name}`], enc }]);
      return id;
    } catch (e) {
      setError(e instanceof Error ? e.message : t("The file could not be encrypted. Try again."));
      return null;
    } finally {
      setBusy(false);
    }
  };
  return { upload, busy, error };
}

/** Pick which AI chats and documents go into the case file for the lawyer. */
export function CaseBuilder({ chatIds, docIds, onChats, onDocs }: { chatIds: string[]; docIds: string[]; onChats: (v: string[]) => void; onDocs: (v: string[]) => void }) {
  const { t } = useI18n();
  const choices = useChatChoices();
  const [docs] = useDocLibrary();
  const file = useRef<HTMLInputElement>(null);
  const toggle = (list: string[], id: string, on: boolean) => (on ? [...list, id] : list.filter((x) => x !== id));
  const box = "mt-0.5 h-4 w-4 accent-[var(--accent)]";

  const { upload, busy, error } = useUploadDoc();
  const add = async (f: File) => { const id = await upload(f); if (id) onDocs([...docIds, id]); };

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-sm font-semibold">{t("AI chats to summarise")}</h3>
        <p className="text-xs text-muted">{t("Select background chats to keep with this case.")}</p>
        <div className="mt-2 space-y-2">
          {choices.map((c) => (
            <label key={c.id} className="flex items-start gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-sm">
              <input type="checkbox" className={box} checked={chatIds.includes(c.id)} onChange={(e) => onChats(toggle(chatIds, c.id, e.target.checked))} />
              <span className="min-w-0 flex-1 truncate">{t(c.title)}</span>
            </label>
          ))}
        </div>
      </div>
      <div>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">{t("Documents (shown as stars)")}</h3>
          <button type="button" onClick={() => file.current?.click()} className="flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-sm"><FilePlus2 size={16} />{busy ? t("Encrypting…") : t("Upload")}</button>
          <input ref={file} type="file" hidden accept=".pdf,.png,.jpg,.jpeg,.txt,.doc,.docx" onChange={(e) => { const f = e.target.files?.[0]; if (f) add(f); e.target.value = ""; }} />
        </div>
        <div className="mt-2 space-y-2">
          {docs.map((d) => (
            <label key={d.id} className="flex items-start gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-sm">
              <input type="checkbox" className={box} checked={docIds.includes(d.id)} onChange={(e) => onDocs(toggle(docIds, d.id, e.target.checked))} />
              <span><span className="font-medium">{t(d.name)}</span>{d.sample && <span className="ml-2 rounded-full bg-user px-2 py-0.5 text-[10px] text-muted">{t("sample")}</span>}<span className="block text-xs text-muted">{t(KIND_LABEL[d.kind])} · {t(d.date)}{d.enc && <span className="ml-2 inline-flex items-center gap-1 text-accent"><Lock size={11} />{t("Encrypted")}</span>}</span></span>
            </label>
          ))}
        </div>
      </div>
      {error && <p role="alert" className="text-sm text-bad">{error}</p>}
      <p className="flex items-start gap-2 text-xs leading-relaxed text-muted"><Lock size={13} className="mt-0.5 shrink-0 text-gold" />{t("Files are encrypted in this browser. Review each original before sharing it with your booked lawyer in the demo.")}</p>
    </div>
  );
}
