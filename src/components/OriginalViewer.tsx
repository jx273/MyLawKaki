"use client";

import { useEffect, useState } from "react";
import { Download, Lock, X } from "lucide-react";
import { KIND_LABEL, type CaseDoc } from "@/lib/case";
import { decryptToBlob, fmtSize } from "@/lib/vault";
import { useI18n } from "@/lib/i18n";

type Loaded = { url: string; mime: string; text?: string } | { error: string } | null;

/** Opens the original file of a star. Uploaded files are decrypted in the browser; sample documents show a demo copy. */
export function OriginalViewer({ doc, onClose }: { doc: CaseDoc; onClose: () => void }) {
  const { t } = useI18n();
  const [res, setRes] = useState<Loaded>(null);

  useEffect(() => {
    if (!doc.enc) return;
    let url = "";
    let live = true;
    decryptToBlob(doc.enc.fileId)
      .then(async (b) => {
        url = URL.createObjectURL(b);
        const text = b.type.startsWith("text/") ? await b.text() : undefined;
        if (live) setRes({ url, mime: b.type, text });
      })
      .catch((e) => live && setRes({ error: e instanceof Error ? e.message : t("The file could not be opened.") }));
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc.enc]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && (e.stopPropagation(), onClose());
    window.addEventListener("keydown", h, true);
    return () => window.removeEventListener("keydown", h, true);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[90] flex flex-col bg-[#05070f]/95 backdrop-blur-sm" style={{ animation: "fade-in .2s" }} role="dialog" aria-modal="true" aria-label={t("Original file: {name}", { name: t(doc.name) })}>
      <header className="flex items-center gap-3 px-4 py-3 text-white">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{t(doc.name)}</p>
          <p className="flex items-center gap-1.5 text-xs text-white/60">
            {t(KIND_LABEL[doc.kind])} · {t(doc.date)}
            {doc.enc ? <><span>·</span><Lock size={11} /> {t("Decrypted in your browser")} · {fmtSize(doc.enc.size)}</> : <><span>·</span>{t("Sample copy for the demo")}</>}
          </p>
        </div>
        {res && "url" in res && (
          <a href={res.url} download={doc.name} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white/10 px-4 text-sm font-medium hover:bg-white/20"><Download size={16} />{t("Save")}</a>
        )}
        <button onClick={onClose} aria-label={t("Close original")} className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"><X size={20} /></button>
      </header>
      <div className="min-h-0 flex-1 overflow-auto px-3 pb-6">
        <div className="mx-auto flex min-h-full max-w-3xl items-start justify-center">
          {!doc.enc && <SamplePaper doc={doc} />}
          {doc.enc && !res && <p className="mt-24 text-sm text-white/70">{t("Decrypting…")}</p>}
          {res && "error" in res && <p role="alert" className="mt-24 max-w-sm text-center text-sm text-red-300">{res.error}</p>}
          {res && "url" in res && <Rendered r={res} name={doc.name} />}
        </div>
      </div>
    </div>
  );
}

function Rendered({ r, name }: { r: { url: string; mime: string; text?: string }; name: string }) {
  const { t } = useI18n();
  if (r.mime.startsWith("image/")) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={r.url} alt={name} className="max-h-[85dvh] w-auto max-w-full rounded-lg bg-white object-contain shadow-2xl" />;
  }
  if (r.mime === "application/pdf") return <iframe src={r.url} title={name} className="h-[85dvh] w-full rounded-lg bg-white shadow-2xl" />;
  if (r.text !== undefined) return <pre className="w-full whitespace-pre-wrap rounded-lg bg-white p-6 text-sm text-neutral-900 shadow-2xl">{r.text}</pre>;
  return <p className="mt-24 max-w-sm text-center text-sm text-white/70">{t("This file type cannot be previewed here. Use Save to download the decrypted copy.")}</p>;
}

/* ---------- demo copies of the sample documents ---------- */
const paper = "w-full rounded-lg bg-[#fdfcf8] p-6 text-neutral-900 shadow-2xl sm:p-10";

/** Translate a sentence that has one bold fragment: the fragment is passed as a placeholder and wrapped in <b>. */
function withBold(t: (s: string, v?: Record<string, string | number>) => string, key: string, bold: string) {
  const parts = t(key, { v: "\u0001" }).split("\u0001");
  return <>{parts[0]}<b>{bold}</b>{parts[1]}</>;
}

function SamplePaper({ doc }: { doc: CaseDoc }) {
  const { t } = useI18n();
  if (doc.id === "d1") {
    const msgs: [boolean, string, string][] = [
      [false, "Hi boss, August salary not in yet. When will it be paid?", "9:12"],
      [true, "Sorry ah, finance is slow this month. Will settle soon.", "9:40"],
      [false, "Understood. Also you said the pay will go up to 3,500?", "9:41"],
      [true, "Yes yes, RM 3,500 from now. Don't worry.", "9:43"],
      [false, "Can we put it in writing?", "9:44"],
    ];
    return (
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-[#e9e2d6] shadow-2xl">
        <div className="bg-[#1f4a3d] px-4 py-3 text-sm font-semibold text-white">{t("Manager")} · {t(doc.date)}</div>
        <div className="space-y-2 p-4">
          {msgs.map(([them, txt, time]) => (
            <div key={txt} className={`flex ${them ? "justify-start" : "justify-end"}`}>
              <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${them ? "bg-white" : "bg-[#d9f3c7]"}`}>{t(txt)}<span className="ml-2 text-[10px] text-neutral-500">{time}</span></div>
            </div>
          ))}
        </div>
        <p className="px-4 pb-3 text-center text-[11px] text-neutral-500">{t("Sample copy made for the demo")}</p>
      </div>
    );
  }
  if (doc.id === "d2") {
    return (
      <article className={paper}>
        <h2 className="text-center font-display text-xl font-semibold">{t("Contract of Employment")}</h2>
        <p className="mt-1 text-center text-xs text-neutral-500">Sample Trading Sdn Bhd · {t(doc.date)}</p>
        <ol className="mt-6 list-decimal space-y-3 pl-5 text-sm leading-relaxed">
          <li>{t("The Employee is appointed as Sales Executive from 1 March 2026.")}</li>
          <li>{withBold(t, "The basic salary is {v} per month, paid on or before the 7th of the following month.", "RM 3,000")}</li>
          <li>{t("Working hours are 9am to 6pm, Monday to Friday.")}</li>
          <li>{t("Either party may end this contract with one month's written notice.")}</li>
        </ol>
        <div className="mt-10 flex justify-between text-xs text-neutral-500"><span>{t("Signed: ________ (Employer)")}</span><span>{t("Signed: ________ (Employee)")}</span></div>
      </article>
    );
  }
  if (doc.id === "d3") {
    return (
      <article className={paper}>
        <h2 className="font-display text-xl font-semibold">{t("Payslip · July 2026")}</h2>
        <p className="text-xs text-neutral-500">{t("Sample Trading Sdn Bhd · paid 7 Aug 2026")}</p>
        <table className="mt-6 w-full text-sm">
          <tbody>
            {[["Basic salary", "3,000.00"], ["EPF (employee)", "−330.00"], ["SOCSO / EIS", "−17.00"], ["Net pay", "2,653.00"]].map(([a, b], i) => (
              <tr key={a} className={`border-b border-neutral-200 ${i === 3 ? "font-semibold" : ""}`}><td className="py-2">{t(a)}</td><td className="py-2 text-right tabular-nums">RM {b}</td></tr>
            ))}
          </tbody>
        </table>
      </article>
    );
  }
  if (doc.id === "d4") {
    const rows = [["01 Aug", "Salary credit (Sample Trading)", "+2,653.00"], ["08 Aug", "Rent transfer", "−900.00"], ["15 Aug", "Utilities", "−146.20"], ["28 Aug", "Grocery", "−212.80"], ["05 Sep", "Phone bill", "−68.00"]];
    return (
      <article className={paper}>
        <h2 className="font-display text-xl font-semibold">{t("Account statement")}</h2>
        <p className="text-xs text-neutral-500">{t("Aug to Sep 2026 · sample")}</p>
        <table className="mt-6 w-full text-sm tabular-nums">
          <tbody>
            {rows.map(([d, tx, a]) => (
              <tr key={d + tx} className="border-b border-neutral-200"><td className="py-2 pr-3 text-neutral-500">{t(d)}</td><td className="py-2">{t(tx)}</td><td className={`py-2 text-right ${a.startsWith("+") ? "text-emerald-700" : ""}`}>{a}</td></tr>
            ))}
          </tbody>
        </table>
        <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">{t("No salary credit is shown after 1 Aug.")}</p>
      </article>
    );
  }
  return (
    <article className={paper}>
      <h2 className="font-display text-xl font-semibold">{t(doc.name)}</h2>
      <p className="mt-2 text-sm text-neutral-600">{t(doc.summary)}</p>
    </article>
  );
}
