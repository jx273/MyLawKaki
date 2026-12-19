"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { useAuth, type User } from "@/lib/auth";
import { useAccounts } from "@/lib/accounts";
import { useDirectory } from "@/lib/directory";
import { useI18n } from "@/lib/i18n";
import { Chip } from "./Chips";
import { LawyerJoin } from "./LawyerJoin";
import { Logo } from "./Logo";

export const ADMIN_EMAIL = "admin@mylawkaki.demo";

export function AuthSheet() {
  const { t } = useI18n();
  const { authOpen, closeAuth, completeAuth } = useAuth();
  const { all: lawyers, find } = useDirectory();
  const { all: accounts, upsert: saveAccount, isSuspended } = useAccounts();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [join, setJoin] = useState(false);
  if (!authOpen) return null;

  const field = "w-full rounded-2xl border border-line bg-bg px-4 py-3 text-base outline-none focus:border-accent";

  const finish = (u: User) => {
    if (isSuspended(u.email)) return setErr("This account is suspended. Please contact the administrator.");
    completeAuth(u);
  };

  const submit = () => {
    if (mode === "up" && name.trim().length < 2) return setErr("Please enter your full name.");
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr("Please enter a valid email address, for example name@example.com.");
    if (pw.length < 6) return setErr("Your password needs at least 6 characters.");
    const mail = email.trim().toLowerCase();
    setErr("");
    if (isSuspended(mail)) return setErr("This account is suspended. Please contact the administrator.");
    if (mode === "up" && (mail === ADMIN_EMAIL || lawyers.some((lawyer) => lawyer.email === mail) || accounts.some((account) => account.email === mail))) return setErr("This email already has an account. Sign in instead.");
    if (mail === ADMIN_EMAIL) return finish({ name: "Administrator", email: mail, role: "admin" });
    const lw = lawyers.find((l) => l.email === mail);
    if (mode === "in" && lw) return finish({ name: lw.name, email: mail, role: "lawyer", lawyerId: lw.id });
    const nm = mode === "up" ? name.trim() : accounts.find((a) => a.email === mail)?.name ?? mail.split("@")[0];
    if (mode === "up") saveAccount({ email: mail, name: nm, role: "user", status: "active" });
    finish({ name: nm, email: mail, role: "user" });
  };

  const demo = (u: User) => { setErr(""); finish(u); };
  const sampleLawyer = find("l1");

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={t("Sign in")}>
      <div className="absolute inset-0 bg-black/40" style={{ animation: "fade-in .2s" }} onClick={closeAuth} />
      <form
        onSubmit={(e) => { e.preventDefault(); submit(); }}
        className="relative max-h-[92dvh] w-full overflow-y-auto rounded-t-[28px] bg-surface p-6 pb-[max(env(safe-area-inset-bottom),1.5rem)] shadow-xl sm:max-w-md sm:rounded-[28px]"
        style={{ animation: "sheet-up .25s ease-out" }}
      >
        <button type="button" onClick={closeAuth} aria-label={t("Close")} className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full hover:bg-user">
          <X size={20} />
        </button>
        {join && <LawyerJoin onClose={() => setJoin(false)} />}
        <Logo size={40} />
        <h2 className="mt-4 font-display text-2xl font-semibold">{t(mode === "in" ? "Sign in to continue" : "Create your account")}</h2>
        <p className="mt-1 text-sm text-muted">
          {t("Asking the AI is free without an account. An account lets you consult a real lawyer and keep your history.")}
        </p>
        {mode === "up" && (
          <div className="mt-4 flex gap-2">
            <Chip on onClick={() => {}}>I need legal help</Chip>
            <Chip on={false} onClick={() => setJoin(true)}>I am a lawyer</Chip>
          </div>
        )}
        <div className="mt-4 space-y-3">
          {mode === "up" && <input className={field} placeholder={t("Full name")} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />}
          <input className={field} placeholder={t("Email")} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          <input className={field} placeholder={t("Password (6+ characters)")} type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete={mode === "in" ? "current-password" : "new-password"} />
        </div>
        {err && <p role="alert" className="mt-3 text-sm text-bad">{t(err)}</p>}
        <button className="mt-4 w-full rounded-2xl bg-accent py-3.5 text-base font-semibold text-accent-fg">
          {t(mode === "in" ? "Sign in" : "Create account")}
        </button>
        <button type="button" onClick={() => { setErr(""); setMode(mode === "in" ? "up" : "in"); }} className="mt-3 w-full py-2 text-sm text-accent">
          {t(mode === "in" ? "New here? Create an account" : "Already have an account? Sign in")}
        </button>
        <p className="mt-1 text-center text-xs text-muted">{t("Prototype: any email and password will work.")}</p>
        {mode === "in" && (
          <div className="mt-3 border-t border-line pt-3">
            <p className="text-center text-xs text-muted">{t("Demo shortcuts")}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" onClick={() => demo({ name: "Aiman Hakim", email: "aiman@example.com", role: "user" })} className="flex-1 rounded-2xl border border-line py-2.5 text-sm">{t("Demo user")}</button>
              {sampleLawyer && <button type="button" onClick={() => demo({ name: sampleLawyer.name, email: sampleLawyer.email, role: "lawyer", lawyerId: sampleLawyer.id })} className="flex-1 rounded-2xl border border-line py-2.5 text-sm">{t("Sample lawyer")}</button>}
              <button type="button" onClick={() => demo({ name: "Administrator", email: ADMIN_EMAIL, role: "admin" })} className="flex-1 rounded-2xl border border-line py-2.5 text-sm">{t("Administrator")}</button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
