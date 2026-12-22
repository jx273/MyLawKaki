"use client";

import { pairedUser } from "@/lib/paired";
import { useState } from "react";
import { Bell, ChevronRight, CreditCard, Languages, Lock, LogOut, Moon, RotateCcw, ShieldCheck, Trash2, UserRound } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { limitFor, usePlan, usePlans } from "@/lib/plan";
import { useInbox } from "@/lib/notify";
import { useTheme } from "@/lib/theme";
import { useUi } from "@/lib/ui";
import { wipeVault } from "@/lib/vault";
import type { CaseDoc } from "@/lib/case";
import { useAccountStored } from "@/lib/account-store";
import { useI18n } from "@/lib/i18n";
import { LangSwitch } from "./LangSwitch";
import { Segmented } from "./Chips";
import { NotifyPrefs } from "./NotifyPrefs";
import { PaymentsView } from "./PaymentsView";
import { Avatar, PageHeader } from "./LawyersTab";

type View = "main" | "notify" | "pay";

export function AccountTab({ initialView = "main", onViewChange }: { initialView?: View; onViewChange?: (v: View) => void }) {
  const { t } = useI18n();
  const { user, signOut, requireAuth } = useAuth();
  const { openPlans } = useUi();
  const { state, used } = usePlan();
  const { plans } = usePlans();
  const { theme, choose } = useTheme();
  const { unread } = useInbox();
  const [docs] = useAccountStored<CaseDoc[]>("mlk-docs", []);
  const [view, setView] = useState<View>(initialView);
  const [confirm, setConfirm] = useState(false);
  const go = (v: View) => { setView(v); onViewChange?.(v); };
  const plan = plans.find((p) => p.id === state.plan)!;
  const lim = limitFor(!!user, state.plan, plans);
  const encrypted = docs.filter((d) => d.enc).length;

  const erase = async () => {
    await wipeVault().catch(() => {});
    Object.keys(localStorage).filter((k) => k.startsWith("mlk-") && k !== "mlk-theme").forEach((k) => localStorage.removeItem(k));
    localStorage.setItem("mlk-seeded", "off");
    location.reload();
  };
  const resetDemo = async () => {
    await wipeVault().catch(() => {});
    const keep = new Set(["mlk-theme", "mlk-user"]);
    Object.keys(localStorage).filter((k) => k.startsWith("mlk-") && !keep.has(k)).forEach((k) => localStorage.removeItem(k));
    location.reload();
  };

  if (view === "pay") {
    return (
      <div className="flex h-full flex-col">
        <PageHeader bell title="Payments and billing" onBack={() => go("main")} />
        <div className="flex-1 overflow-y-auto px-4 pb-8 pt-4"><div className="mx-auto max-w-2xl"><PaymentsView /></div></div>
      </div>
    );
  }
  if (view === "notify") {
    return (
      <div className="flex h-full flex-col">
        <PageHeader bell title="Notifications" onBack={() => go("main")} />
        <div className="flex-1 overflow-y-auto px-4 pb-8 pt-4">
          <div className="mx-auto max-w-2xl">
            <p className="mb-4 text-sm text-muted">{t("Choose exactly what you want to hear about. Anything you turn off is hidden from your notifications right away.")}</p>
            <NotifyPrefs />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <PageHeader bell laws title="Account" />
      <div className="flex-1 overflow-y-auto px-4 pb-8 pt-4">
        <div className="mx-auto max-w-2xl space-y-4">
          {user ? (
            <div className="card flex items-center gap-4 rounded-2xl p-5">
              <Avatar name={user.name} size={56} />
              <div className="min-w-0 flex-1"><p className="truncate font-display text-xl font-semibold">{user.name}</p><p className="truncate text-sm text-muted">{user.email}</p></div>
            </div>
          ) : (
            <div className="card rounded-2xl p-5">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent"><UserRound size={22} /></span>
              <h2 className="mt-3 font-display text-xl font-semibold">{t("You are using MyLawKaki as a guest")}</h2>
              <p className="mt-1 text-sm text-muted">{t("Guests can ask the AI. Sign in to consult a real lawyer, keep your history and get notifications.")}</p>
              <button onClick={() => requireAuth(() => {})} className="mt-4 w-full rounded-xl bg-accent py-3 font-semibold text-accent-fg">{t("Sign in or create account")}</button>
            </div>
          )}

          <div className="rounded-2xl bg-accent p-5 text-sm text-accent-fg shadow-[var(--shadow)]">
            <p className="eyebrow !text-accent-fg opacity-70">{t("Your plan")}</p>
            <p className="mt-1 font-display text-2xl font-semibold">{user ? t(plan.name) : t("Guest")}</p>
            <p className="mt-1 opacity-80">{lim === null ? t("Unlimited AI questions") : t("{used} of {limit} AI questions used today", { used: Math.min(used, lim), limit: lim })}{user && state.credits > 0 ? ` · ${t(state.credits > 1 ? "{n} lawyer credits left" : "{n} lawyer credit left", { n: state.credits })}` : ""}</p>
            <button onClick={openPlans} className="mt-4 w-full rounded-xl bg-accent-fg py-2.5 font-semibold text-accent">{t("See plans")}</button>
          </div>

          <section className="card divide-y divide-line rounded-2xl">
            <button onClick={() => requireAuth(() => go("pay"))} className="flex w-full items-center gap-3 px-4 py-4 text-left">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent"><CreditCard size={18} /></span>
              <span className="min-w-0 flex-1"><span className="block text-[15px] font-medium">{t("Payments and billing")}</span><span className="block text-xs text-muted">{t("Cards, banks, wallets and receipts")}</span></span>
              <ChevronRight size={18} className="text-muted" />
            </button>
            <button onClick={() => go("notify")} className="flex w-full items-center gap-3 px-4 py-4 text-left">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent"><Bell size={18} /></span>
              <span className="min-w-0 flex-1"><span className="block text-[15px] font-medium">{t("Notifications")}</span><span className="block text-xs text-muted">{t("Choose topics and how you hear about them")}</span></span>
              {unread > 0 && <span className="rounded-full bg-gold px-2 py-0.5 text-xs font-semibold text-bg">{unread}</span>}
              <ChevronRight size={18} className="text-muted" />
            </button>
            <div className="flex items-center gap-3 px-4 py-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent"><Moon size={18} /></span>
              <span className="flex-1 text-[15px] font-medium">{t("Appearance")}</span>
              <Segmented label={t("Appearance")} value={theme} onChange={choose} options={[{ id: "system", label: "Auto" }, { id: "light", label: "Light" }, { id: "dark", label: "Dark" }]} />
            </div>
            <div className="flex flex-wrap items-center gap-3 px-4 py-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent"><Languages size={18} /></span>
              <span className="flex-1 text-[15px] font-medium">{t("Language")}</span>
              <LangSwitch />
            </div>
          </section>

          <section className="card rounded-2xl p-5 text-sm">
            <p className="flex items-center gap-2 font-semibold"><ShieldCheck size={18} className="text-accent" />{t("Privacy and data")}</p>
            <ul className="mt-3 space-y-2 leading-relaxed text-muted">
              <li className="flex gap-2"><Lock size={15} className="mt-0.5 shrink-0 text-gold" />{t("Personal details in your AI questions are hidden before they reach the AI.")}</li>
              <li className="flex gap-2"><Lock size={15} className="mt-0.5 shrink-0 text-gold" />{t(encrypted === 1 ? "Files you upload are encrypted in your browser ({n} encrypted file now). Only the lawyer you choose can see them." : "Files you upload are encrypted in your browser ({n} encrypted files now). Only the lawyer you choose can see them.", { n: encrypted })}</li>
            </ul>
            {pairedUser() ? <p className="mt-3">Paired demonstration · Use sample data only.</p> : <>
            {!confirm ? (
              <button onClick={() => setConfirm(true)} className="mt-4 flex items-center gap-2 text-sm font-medium text-bad"><Trash2 size={15} />{t("Erase my data on this device")}</button>
            ) : (
              <div className="mt-4 rounded-xl bg-bad-soft p-3">
                <p className="text-sm">{t("This deletes chats, documents, case file, and settings stored on this device. It cannot be undone.")}</p>
                <div className="mt-3 flex gap-2"><button onClick={erase} className="rounded-lg bg-bad px-3 py-2 text-sm font-semibold text-bg">{t("Erase everything")}</button><button onClick={() => setConfirm(false)} className="rounded-lg border border-line bg-surface px-3 py-2 text-sm font-medium">{t("Cancel")}</button></div>
              </div>
            )}
            <button onClick={resetDemo} className="mt-3 flex items-center gap-2 text-sm font-medium text-accent"><RotateCcw size={15} />{t("Reset demo data (for testing)")}</button></>}
          </section>

          {user && <button onClick={signOut} className="flex w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface py-3 text-sm font-medium hover:border-accent"><LogOut size={16} />{t("Sign out")}</button>}
        </div>
      </div>
    </div>
  );
}
