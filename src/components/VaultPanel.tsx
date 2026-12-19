"use client";

import { useRef, useState } from "react";
import { Eye, FileLock2, Fingerprint, KeyRound, Lock, ShieldCheck, Trash2, UploadCloud } from "lucide-react";
import { KIND_LABEL } from "@/lib/case";
import { ALGO, decryptToBlob, fmtSize, MAX_BYTES, removeFromVault } from "@/lib/vault";
import { useUi } from "@/lib/ui";
import { useI18n } from "@/lib/i18n";
import { useDocLibrary, useUploadDoc } from "./CaseBuilder";

/** Your documents. Every uploaded file is encrypted in the browser before it is stored. */
export function VaultPanel() {
  const { t } = useI18n();
  const [docs, setDocs] = useDocLibrary();
  const { upload, busy, error } = useUploadDoc();
  const { toast } = useUi();
  const input = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [opening, setOpening] = useState("");
  const [err, setErr] = useState("");

  const pick = async (files: FileList | null) => {
    const f = files?.[0];
    if (!f) return;
    const id = await upload(f);
    if (id) toast(t("Encrypted and saved to your vault"));
  };
  const view = async (id: string, fileId: string) => {
    setOpening(id);
    setErr("");
    try {
      const url = URL.createObjectURL(await decryptToBlob(fileId));
      window.open(url, "_blank", "noopener");
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "The file could not be opened.");
    } finally {
      setOpening("");
    }
  };
  const del = async (id: string, fileId?: string) => {
    if (fileId) await removeFromVault(fileId);
    setDocs((p) => p.filter((d) => d.id !== id));
    toast(t("File deleted from your vault"));
  };

  return (
    <div className="space-y-5">
      <section className="rounded-2xl bg-accent p-5 text-accent-fg shadow-[var(--shadow)]">
        <p className="flex items-center gap-2 text-sm font-semibold"><ShieldCheck size={18} />{t("Encrypted vault")}</p>
        <p className="mt-1.5 text-sm leading-relaxed opacity-80">{t("Each file is locked on this device before it is stored. The AI never receives your files, and only the lawyer you choose can open them.")}</p>
        <ul className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
          {[[Lock, ALGO, "Encryption"], [KeyRound, "Device key", "Not exportable"], [Fingerprint, "Fingerprint", "Shown for each file"]].map(([I, a, b]) => {
            const Icon = I as typeof Lock;
            return <li key={a as string} className="flex items-center gap-2 rounded-xl bg-accent-fg/10 px-3 py-2"><Icon size={15} className="shrink-0" /><span><span className="block font-semibold">{t(a as string)}</span><span className="opacity-75">{t(b as string)}</span></span></li>;
          })}
        </ul>
      </section>

      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files); }}
        className={`rounded-2xl border-2 border-dashed p-6 text-center ${drag ? "border-accent bg-accent-soft" : "border-line bg-surface"}`}
      >
        <UploadCloud size={26} className="mx-auto text-accent" />
        <p className="mt-2 text-[15px] font-medium">{t(busy ? "Encrypting your file…" : "Drop a file here, or choose one")}</p>
        <p className="mt-0.5 text-xs text-muted">{t("PDF, image, or text. Up to {size}. Contract, payslip, bank statement, letter or chat screenshot.", { size: fmtSize(MAX_BYTES) })}</p>
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className="mt-4 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-accent-fg disabled:opacity-50">{t("Choose file")}</button>
        <input ref={input} type="file" hidden accept=".pdf,.png,.jpg,.jpeg,.txt,.doc,.docx" onChange={(e) => { pick(e.target.files); e.target.value = ""; }} />
      </div>
      {(error || err) && <p role="alert" className="text-sm text-bad">{t(error || err)}</p>}

      <section>
        <h3 className="eyebrow mb-2">{t("Your documents ({n})", { n: docs.length })}</h3>
        <ul className="space-y-2">
          {docs.map((d) => (
            <li key={d.id} className="card flex items-center gap-3 rounded-2xl p-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">{d.enc ? <FileLock2 size={19} /> : <Lock size={19} className="opacity-40" />}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium">{d.name}</span>
                <span className="block text-xs text-muted">
                  {t(KIND_LABEL[d.kind])} · {t(d.date)}
                  {d.enc ? ` · ${fmtSize(d.enc.size)}` : ""}
                </span>
                <span className="mt-0.5 block text-[11px] text-muted">
                  {d.enc ? <><span className="font-medium text-accent">{t("Encrypted")}</span> · {t("fingerprint")} <span className="font-mono">{d.enc.fp}</span></> : t("Sample document, not a real file")}
                </span>
              </span>
              {d.enc && <button onClick={() => view(d.id, d.enc!.fileId)} disabled={opening === d.id} aria-label={t("Open {name}", { name: d.name })} className="flex h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-user hover:text-fg"><Eye size={18} /></button>}
              {!d.sample && <button onClick={() => del(d.id, d.enc?.fileId)} aria-label={t("Delete {name}", { name: d.name })} className="flex h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-bad-soft hover:text-bad"><Trash2 size={18} /></button>}
            </li>
          ))}
        </ul>
      </section>
      <p className="text-xs leading-relaxed text-muted">{t("Prototype: the key is kept in this browser. The full system keeps keys in a key management service, uses HTTPS in transit, and releases a file only to the lawyer you chose.")}</p>
    </div>
  );
}
