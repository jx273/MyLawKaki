"use client";

import { useState } from "react";
import { CreditCard, Download, Landmark, Plus, Printer, ReceiptText, Smartphone, Star, Trash2, X } from "lucide-react";
import { useDirectory } from "@/lib/directory";
import { PAYMENT_STATUS, brandOf, luhn, rm, useBilling, useMethods, type BillingRow } from "@/lib/payments";
import { useUi } from "@/lib/ui";
import { useI18n } from "@/lib/i18n";
import { FIELD, Pill } from "./Chips";

type T = (s: string, v?: Record<string, string | number>) => string;
/** Billing descriptions are stored in English; translate the known patterns at display time. */
function billDesc(t: T, d: string) {
  const c = d.match(/^Consultation with (.+)$/);
  if (c) return t("Consultation with {name}", { name: c[1] });
  const p = d.match(/^(.+) plan, 1 month$/);
  if (p) return t("{plan} plan, 1 month", { plan: t(p[1]) });
  return t(d);
}

export function Receipt({ r, who, onClose }: { r: BillingRow; who: string; onClose: () => void }) {
  const { t, locale } = useI18n();
  return (
    <div className="fixed inset-0 z-[88] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={t("Receipt")}>
      <div className="absolute inset-0 bg-black/50" style={{ animation: "fade-in .2s" }} onClick={onClose} />
      <div className="relative w-full overflow-hidden rounded-t-[28px] bg-[#fdfcf8] p-6 text-neutral-900 shadow-2xl sm:max-w-sm sm:rounded-[28px]" style={{ animation: "sheet-up .25s ease-out" }}>
        <button onClick={onClose} aria-label={t("Close receipt")} className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5 print:hidden"><X size={18} /></button>
        <p className="font-display text-xl font-semibold">MyLaw<span className="italic text-[#a8803a]">Kaki</span></p>
        <p className="text-xs text-neutral-500">MyLawKaki Sdn Bhd (demo) · Kuala Lumpur</p>
        <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">{t("Receipt {no}", { no: r.receipt })}</p>
        <table className="mt-2 w-full text-sm"><tbody className="divide-y divide-neutral-200">
          {[["Date", new Date(r.at).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" })], ["Billed to", t(who)], ["Description", billDesc(t, r.desc)], ["Payment method", r.method], ["Gateway reference", r.ref], ["Status", t(PAYMENT_STATUS[r.status])]].map(([k, v]) => <tr key={k}><td className="py-2 pr-3 text-xs text-neutral-500">{t(k)}</td><td className="py-2 text-right font-medium">{v}</td></tr>)}
        </tbody></table>
        <div className="mt-3 flex items-baseline justify-between border-t-2 border-neutral-900 pt-3"><span className="font-semibold">{t("Total")}</span><span className="font-display text-2xl font-semibold tabular-nums">{rm(r.amount)}</span></div>
        <p className="mt-3 text-[11px] text-neutral-500">{t("Sandbox receipt for the prototype. Not a tax invoice.")}</p>
        <button onClick={() => window.print()} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-neutral-900 py-3 text-sm font-semibold text-white print:hidden"><Printer size={16} />{t("Print or save as PDF")}</button>
      </div>
    </div>
  );
}

/** Saved payment methods and the user's payment history. */
export function PaymentsView() {
  const { t, locale } = useI18n();
  const { list, add, remove, makeDefault } = useMethods();
  const { find } = useDirectory();
  const rows = useBilling((id) => find(id)?.name ?? t("a lawyer"));
  const { toast } = useUi();
  const [adding, setAdding] = useState<null | "card" | "fpx" | "ewallet">(null);
  const [num, setNum] = useState(""); const [exp, setExp] = useState(""); const [err, setErr] = useState("");
  const [bank, setBank] = useState("Maybank2u"); const [wallet, setWallet] = useState("Touch 'n Go eWallet");
  const [rec, setRec] = useState<BillingRow | null>(null);
  const digits = num.replace(/\D/g, "");
  const total = rows.filter((r) => r.status === "paid").reduce((a, r) => a + r.amount, 0);

  const saveCard = () => {
    if (!luhn(digits)) return setErr(t("This card number is not valid. Try 4242 4242 4242 4242."));
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(exp)) return setErr(t("Enter the expiry as MM/YY."));
    add({ id: `m${Date.now()}`, type: "card", brand: brandOf(num), last4: digits.slice(-4), exp, label: `${brandOf(num)} •••• ${digits.slice(-4)}` });
    setAdding(null); setNum(""); setExp(""); setErr(""); toast(t("Card saved"));
  };
  const Icon = (ty: string) => (ty === "card" ? CreditCard : ty === "fpx" ? Landmark : Smartphone);

  return (
    <div className="space-y-5">
      <section>
        <div className="mb-2 flex items-center justify-between"><h2 className="font-display text-lg font-semibold">{t("Payment methods")}</h2><span className="text-xs text-muted">{t("{n} saved", { n: list.length })}</span></div>
        <ul className="space-y-2">
          {list.map((m) => { const I = Icon(m.type); return (
            <li key={m.id} className="card flex items-center gap-3 rounded-2xl p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent"><I size={18} /></span>
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{m.label}</span><span className="block text-xs text-muted">{m.exp ? t("Expires {exp}", { exp: m.exp }) : t(m.type === "fpx" ? "Online banking" : "E-wallet")}</span></span>
              {m.isDefault ? <Pill tone="ok">{t("Default")}</Pill> : <button onClick={() => makeDefault(m.id)} className="inline-flex items-center gap-1 text-xs font-medium text-accent"><Star size={13} />{t("Make default")}</button>}
              <button onClick={() => remove(m.id)} aria-label={t("Remove {label}", { label: m.label })} className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-bad-soft hover:text-bad"><Trash2 size={16} /></button>
            </li>
          ); })}
          {list.length === 0 && <li className="card rounded-2xl p-5 text-center text-sm text-muted">{t("No saved payment methods yet. You can add one here or at checkout.")}</li>}
        </ul>
        {!adding ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {([["card", "Add card"], ["fpx", "Add bank"], ["ewallet", "Add e-wallet"]] as const).map(([k, l]) => <button key={k} onClick={() => setAdding(k)} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-2 text-sm font-medium hover:border-accent"><Plus size={14} />{t(l)}</button>)}
          </div>
        ) : (
          <div className="card tab-in mt-3 space-y-2.5 rounded-2xl p-4">
            {adding === "card" && <>
              <input className={FIELD} inputMode="numeric" placeholder={t("Card number")} aria-label={t("Card number")} value={num.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim()} onChange={(e) => setNum(e.target.value)} />
              <input className={FIELD} placeholder={t("MM/YY")} aria-label={t("Expiry")} value={exp} onChange={(e) => { const d = e.target.value.replace(/\D/g, "").slice(0, 4); setExp(d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d); }} />
              <p className="text-[11px] text-muted">{t("Only the brand, last 4 digits and expiry are saved. The sandbox gateway holds the card.")}</p>
            </>}
            {adding === "fpx" && <select className={FIELD} aria-label={t("Bank")} value={bank} onChange={(e) => setBank(e.target.value)}>{["Maybank2u", "CIMB Clicks", "Public Bank", "RHB Now", "Hong Leong Connect", "AmBank", "Bank Islam", "BSN"].map((b) => <option key={b}>{b}</option>)}</select>}
            {adding === "ewallet" && <select className={FIELD} aria-label={t("Wallet")} value={wallet} onChange={(e) => setWallet(e.target.value)}>{["Touch 'n Go eWallet", "GrabPay", "Boost", "ShopeePay"].map((b) => <option key={b}>{b}</option>)}</select>}
            {err && <p role="alert" className="text-sm text-bad">{t(err)}</p>}
            <div className="flex gap-2">
              <button onClick={() => { if (adding === "card") return saveCard(); add({ id: `m${Date.now()}`, type: adding!, label: adding === "fpx" ? `FPX · ${bank}` : wallet }); setAdding(null); toast(t("Payment method saved")); }} className="flex-1 rounded-xl bg-accent py-3 text-sm font-semibold text-accent-fg">{t("Save")}</button>
              <button onClick={() => { setAdding(null); setErr(""); }} className="rounded-xl border border-line px-5 py-3 text-sm font-medium">{t("Cancel")}</button>
            </div>
          </div>
        )}
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between"><h2 className="font-display text-lg font-semibold">{t("Payment history")}</h2><span className="text-xs text-muted">{t("Total paid {amount}", { amount: rm(total) })}</span></div>
        <ul className="card divide-y divide-line rounded-2xl">
          {rows.map((r) => (
            <li key={r.id}>
              <button onClick={() => setRec(r)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-user/50">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-user text-muted"><ReceiptText size={16} /></span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{billDesc(t, r.desc)}</span><span className="block text-xs text-muted">{new Date(r.at).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" })} · {r.method}</span></span>
                <span className="text-right"><span className={`block text-sm font-semibold tabular-nums ${r.status === "refunded" ? "line-through opacity-60" : ""}`}>{rm(r.amount)}</span>{r.status !== "paid" ? <Pill tone="wait">{t(PAYMENT_STATUS[r.status])}</Pill> : <span className="inline-flex items-center gap-1 text-[11px] text-muted"><Download size={11} />{t("Receipt")}</span>}</span>
              </button>
            </li>
          ))}
          {rows.length === 0 && <li className="p-6 text-center text-sm text-muted">{t("Payments for consultations and plans will appear here.")}</li>}
        </ul>
        <p className="mt-2 text-xs text-muted">{t("If a lawyer declines your request, the fee is refunded to the same method within 3 to 5 working days (simulated).")}</p>
      </section>
      {rec && <Receipt r={rec} who="You" onClose={() => setRec(null)} />}
    </div>
  );
}
