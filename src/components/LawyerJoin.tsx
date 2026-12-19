"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, CheckCircle2, X } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useAccounts } from "@/lib/accounts";
import { useDirectory } from "@/lib/directory";
import { useI18n } from "@/lib/i18n";
import { AREAS, SLOTS } from "@/lib/lawyers";
import { BTN, BTN2, Chip, FIELD } from "./Chips";
import { Logo } from "./Logo";

const BODIES = ["Malaysian Bar", "Sabah Law Association", "Advocates' Association of Sarawak"];
const LANGS = ["English", "Bahasa Melayu", "Mandarin", "Tamil", "Hokkien", "Cantonese"];
const STEPS = ["Account", "Credentials", "Practice"];
const thisYear = new Date().getFullYear();

/** Full-screen application for lawyers. Ends with an account in "pending" status until an administrator verifies it. */
export function LawyerJoin({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const { completeAuth } = useAuth();
  const { upsert, all: lawyers } = useDirectory();
  const { upsert: saveAccount, all: accounts } = useAccounts();
  const [step, setStep] = useState(0);
  const [done, setDone] = useState<null | { id: string; name: string; email: string }>(null);
  const [err, setErr] = useState("");
  const [f, setF] = useState({ name: "", email: "", pw: "", body: BODIES[0], barNo: "", admitted: "", cert: "", clean: false, firm: "", city: "", fee: "100", areas: [] as string[], langs: ["English"], bio: "", agree: false });
  const set = (p: Partial<typeof f>) => { setErr(""); setF((x) => ({ ...x, ...p })); };
  const fee = Number(f.fee) || 0;

  const check = (): string => {
    if (step === 0) {
      if (f.name.trim().length < 3) return "Please enter your full name as on your practising certificate.";
      if (!/^\S+@\S+\.\S+$/.test(f.email)) return "Please enter a valid email address, for example name@example.com.";
      if (f.pw.length < 6) return "Your password needs at least 6 characters.";
      if (accounts.some((a) => a.email === f.email.trim().toLowerCase())) return "This email already has an account. Sign in instead.";
    }
    if (step === 1) {
      if (f.barNo.trim().length < 3) return "Please enter your Bar membership or practising certificate number.";
      const y = Number(f.admitted);
      if (!(y >= 1960 && y <= thisYear)) return "Please enter the year you were admitted to the Bar.";
      if (!f.cert) return "Please upload your practising certificate.";
      if (!f.clean) return "Please confirm the declaration to continue.";
    }
    if (step === 2) {
      if (!f.firm.trim() || !f.city.trim()) return "Please enter your firm and city.";
      if (!(fee >= 30 && fee <= 1000)) return "Please enter a fee between RM 30 and RM 1,000 for 30 minutes.";
      if (f.areas.length === 0) return "Please choose at least one practice area.";
      if (f.bio.trim().length < 30) return "Please write a short introduction of at least 30 characters.";
    }
    if (step === 2 && !f.agree) return "Please accept the lawyer agreement to submit.";
    return "";
  };
  const next = () => {
    const e = check();
    if (e) return setErr(e);
    if (step < STEPS.length - 1) return setStep(step + 1);
    const mail = f.email.trim().toLowerCase();
    if (accounts.some((account) => account.email === mail) || lawyers.some((lawyer) => lawyer.email === mail)) return setErr("This email already has an account. Sign in instead.");
    const id = crypto.randomUUID();
    upsert({ id, name: f.name.trim(), firm: f.firm.trim(), areas: f.areas, location: f.city.trim(), years: Math.max(0, thisYear - Number(f.admitted)), rating: 0, reviews: 0, fee, languages: f.langs, bio: f.bio.trim(), slots: SLOTS, email: mail, status: "pending", certificate: f.cert, submittedAt: Date.now(), barBody: f.body, barNo: f.barNo.trim(), admitted: Number(f.admitted), agreedAt: Date.now() });
    saveAccount({ email: mail, name: f.name.trim(), role: "lawyer", status: "active" });
    setDone({ id, name: f.name.trim(), email: mail });
  };

  const enter = () => done && completeAuth({ name: done.name, email: done.email, role: "lawyer", lawyerId: done.id });

  return createPortal(
    <div className="fixed inset-0 z-[85] flex flex-col bg-bg bg-sky" role="dialog" aria-modal="true" aria-label={t("Join as a lawyer")}>
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line/60 px-3 glass">
        {step > 0 && !done ? <button onClick={() => setStep(step - 1)} aria-label={t("Back")} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-user"><ArrowLeft size={20} /></button> : <Logo size={28} />}
        <h1 className="flex-1 truncate font-display text-lg font-semibold">{t("Join as a lawyer")}</h1>
        <button onClick={onClose} aria-label={t("Close")} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-user"><X size={20} /></button>
      </header>
      {!done && (
        <div className="px-4 pt-3" aria-label={t("Step {n} of {m}", { n: step + 1, m: STEPS.length })}>
          <div className="mx-auto flex max-w-xl gap-1.5">{STEPS.map((s, i) => <span key={s} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= step ? "bg-accent" : "bg-user"}`} />)}</div>
          <p className="mx-auto mt-1.5 max-w-xl text-xs text-muted">{t("Step {n} of {m}", { n: step + 1, m: STEPS.length })} · {t(STEPS[step])}</p>
        </div>
      )}
      <div className="flex-1 overflow-y-auto px-4 pb-6 pt-3">
        <div className="tab-in mx-auto max-w-xl space-y-3" key={done ? "done" : step}>
          {done ? (
            <>
              <div className="flex flex-col items-center py-6 text-center">
                <CheckCircle2 size={36} className="text-accent" />
                <h2 className="mt-4 font-display text-2xl font-semibold">{t("Application submitted")}</h2>
                <p className="mt-2 text-sm text-muted">{t("Your profile will appear in the lawyer list after approval. Check your status in Profile.")}</p>
              </div>
              <button className={`${BTN} w-full`} onClick={enter}>{t("Open consultations")}</button>
            </>
          ) : step === 0 ? (
            <>
              <h2 className="font-display text-2xl font-semibold">{t("Create your account")}</h2>
              <input className={FIELD} placeholder={t("Full name (as on your practising certificate)")} aria-label={t("Full name")} value={f.name} onChange={(e) => set({ name: e.target.value })} autoComplete="name" />
              <input className={FIELD} type="email" placeholder={t("Email")} aria-label={t("Email")} value={f.email} onChange={(e) => set({ email: e.target.value })} autoComplete="email" />
              <input className={FIELD} type="password" placeholder={t("Password (6+ characters)")} aria-label={t("Password")} value={f.pw} onChange={(e) => set({ pw: e.target.value })} autoComplete="new-password" />
            </>
          ) : step === 1 ? (
            <>
              <h2 className="font-display text-2xl font-semibold">{t("Your credentials")}</h2>
              <p className="text-sm text-muted">{t("Clients only see verified lawyers. An administrator checks these details against the Bar records.")}</p>
              <select className={FIELD} aria-label={t("Bar body")} value={f.body} onChange={(e) => set({ body: e.target.value })}>{BODIES.map((b) => <option key={b} value={b}>{t(b)}</option>)}</select>
              <input className={FIELD} placeholder={t("Bar membership or practising certificate number")} aria-label={t("Membership number")} value={f.barNo} onChange={(e) => set({ barNo: e.target.value })} />
              <input className={FIELD} inputMode="numeric" placeholder={t("Year admitted to the Bar")} aria-label={t("Year admitted")} value={f.admitted} onChange={(e) => set({ admitted: e.target.value.replace(/\D/g, "").slice(0, 4) })} />
              <label className="block rounded-2xl border border-dashed border-line bg-surface p-4 text-sm"><span className="font-semibold">{t("Practising certificate")}</span><span className="block text-xs text-muted">{f.cert ? t("Selected: {name}", { name: f.cert }) : t("PDF or photo. Only the file name is kept in this prototype.")}</span><input type="file" accept=".pdf,image/*" className="mt-2 block text-xs" onChange={(e) => set({ cert: e.target.files?.[0]?.name ?? "" })} /></label>
              <label className="flex items-start gap-2.5 text-sm"><input type="checkbox" className="mt-1 h-4 w-4" checked={f.clean} onChange={(e) => set({ clean: e.target.checked })} />{t("I confirm I hold a valid practising certificate and have no suspension or pending disciplinary order.")}</label>
            </>
          ) : (
            <>
              <h2 className="font-display text-2xl font-semibold">{t("Your practice")}</h2>
              <input className={FIELD} placeholder={t("Law firm")} aria-label={t("Law firm")} value={f.firm} onChange={(e) => set({ firm: e.target.value })} />
              <div className="grid grid-cols-2 gap-2"><input className={FIELD} placeholder={t("City")} aria-label={t("City")} value={f.city} onChange={(e) => set({ city: e.target.value })} /><input className={FIELD} inputMode="numeric" placeholder={t("Fee (RM / 30 min)")} aria-label={t("Fee (RM / 30 min)")} value={f.fee} onChange={(e) => set({ fee: e.target.value.replace(/\D/g, "") })} /></div>
              <p className="text-sm font-semibold">{t("Practice areas")}</p>
              <div className="flex flex-wrap gap-2">{AREAS.filter((a) => a !== "All").map((a) => <Chip key={a} on={f.areas.includes(a)} onClick={() => set({ areas: f.areas.includes(a) ? f.areas.filter((x) => x !== a) : [...f.areas, a] })}>{a}</Chip>)}</div>
              <p className="text-sm font-semibold">{t("Languages")}</p>
              <div className="flex flex-wrap gap-2">{LANGS.map((a) => <Chip key={a} on={f.langs.includes(a)} onClick={() => set({ langs: f.langs.includes(a) ? f.langs.filter((x) => x !== a) : [...f.langs, a] })}>{a}</Chip>)}</div>
              <textarea className={`${FIELD} resize-none`} rows={4} placeholder={t("Short introduction clients will read")} aria-label={t("Introduction")} value={f.bio} onChange={(e) => set({ bio: e.target.value })} />
              <div className="card space-y-2 rounded-2xl p-4 text-sm">
                <p>{t("Keep client information confidential, check for conflicts before accepting requests, and follow your professional obligations.")}</p>
                <label className="flex items-start gap-2.5"><input type="checkbox" className="mt-1 h-4 w-4" checked={f.agree} onChange={(event) => set({ agree: event.target.checked })} />{t("I have read and accept the lawyer agreement above.")}</label>
              </div>
            </>
          )}
          {err && <p role="alert" className="text-sm text-bad">{t(err)}</p>}
        </div>
      </div>
      {!done && (
        <div className="shrink-0 border-t border-line bg-surface/95 p-3 backdrop-blur"><div className="mx-auto flex max-w-xl gap-2">{step > 0 && <button className={BTN2} onClick={() => setStep(step - 1)}>{t("Back")}</button>}<button className={`${BTN} flex-1`} onClick={next}>{step === STEPS.length - 1 ? t("Submit application") : t("Continue")}</button></div></div>
      )}
    </div>
  , document.body);
}
