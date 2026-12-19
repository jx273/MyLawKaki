"use client";

import { useEffect, useState } from "react";
import { Check, CreditCard, Landmark, Lock, ShieldCheck, Smartphone, X } from "lucide-react";
import { BANKS, brandOf, luhn, ref as mkRef, receiptNo, rm, useMethods, WALLETS, type Method } from "@/lib/payments";
import { useI18n } from "@/lib/i18n";
import { FIELD } from "./Chips";

export type PaidResult = { method: string; ref: string; receipt: string; amount: number };
type Choice = { kind: "saved"; id: string } | { kind: "card" } | { kind: "fpx"; bank: string } | { kind: "ewallet"; wallet: string };
type Step = "method" | "auth" | "processing" | "done" | "failed";

const STEPS = ["Contacting your bank", "Authorising the payment", "Confirming with the merchant"];
const DECLINE = "4000000000000002";

/** A pretend payment gateway. It follows the same steps as a real one: choose a method, authenticate, wait for the result. */
export function GatewaySheet({ amount, title, payee, lines, onClose, onSuccess, onAuthorize }: { amount: number; title: string; payee: string; lines: { label: string; value: string }[]; onClose: () => void; onSuccess: (r: PaidResult) => void; onAuthorize?: (r: PaidResult) => Promise<boolean> }) {
  const { t } = useI18n();
  const { list, add } = useMethods();
  const [step, setStep] = useState<Step>("method");
  const [choice, setChoice] = useState<Choice | null>(null);
  const [num, setNum] = useState("");
  const [name, setName] = useState("");
  const [exp, setExp] = useState("");
  const [cvc, setCvc] = useState("");
  const [save, setSave] = useState(true);
  const [otp, setOtp] = useState("");
  const [err, setErr] = useState("");
  const [tick, setTick] = useState(0);
  const [result, setResult] = useState<PaidResult | null>(null);
  const [why, setWhy] = useState("");

  const sel = choice ?? (list.length ? { kind: "saved" as const, id: (list.find((m) => m.isDefault) ?? list[0]).id } : { kind: "card" as const });
  const saved = sel.kind === "saved" ? list.find((m) => m.id === sel.id) : undefined;
  const cardLike = sel.kind === "card" || saved?.type === "card";
  const label = sel.kind === "card" ? `${brandOf(num)} •••• ${num.replace(/\D/g, "").slice(-4)}` : sel.kind === "fpx" ? `FPX · ${sel.bank}` : sel.kind === "ewallet" ? sel.wallet : saved?.label ?? "Saved method";
  const digits = num.replace(/\D/g, "");

  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && step !== "processing" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [step, onClose]);

  useEffect(() => {
    if (step !== "processing") return;
    const ts = [setTimeout(() => setTick(1), 700), setTimeout(() => setTick(2), 1400), setTimeout(async () => {
      if (sel.kind === "card" && digits === DECLINE) { setWhy("Your card was declined by the issuing bank. Try another card or payment method."); setStep("failed"); return; }
      const payment = { method: label, ref: mkRef(), receipt: receiptNo(), amount };
      try {
        if (onAuthorize && !(await onAuthorize(payment))) {
          setWhy("The appointment could not be confirmed. The sandbox payment was not applied.");
          setStep("failed");
          return;
        }
        setResult(payment);
        setStep("done");
      } catch {
        setWhy("The sandbox transaction could not be saved. Try again.");
        setStep("failed");
      }
    }, 2200)];
    return () => ts.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const toAuth = () => {
    setErr("");
    if (sel.kind === "card") {
      if (!luhn(digits)) return setErr("This card number is not valid. Check the digits, or use the test card shown below.");
      if (!name.trim()) return setErr("Enter the name on the card.");
      if (!/^(0[1-9]|1[0-2])\s?\/\s?\d{2}$/.test(exp)) return setErr("Enter the expiry as MM/YY.");
      if (!/^\d{3,4}$/.test(cvc)) return setErr("Enter the 3 or 4 digit security code.");
    }
    setOtp(""); setStep("auth");
  };
  const confirmAuth = () => {
    if (cardLike && otp !== "123456") return setErr("That code is not correct. In this demo the code is 123456.");
    setErr(""); setTick(0);
    if (sel.kind === "card" && save) add({ id: `m${Date.now()}`, type: "card", brand: brandOf(num), last4: digits.slice(-4), exp, label: `${brandOf(num)} •••• ${digits.slice(-4)}` } satisfies Method);
    setStep("processing");
  };
  const fmtNum = (v: string) => v.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();
  const fmtExp = (v: string) => { const d = v.replace(/\D/g, "").slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; };

  const row = "flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left text-sm";
  return (
    <div className="fixed inset-0 z-[85] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={t("Secure payment")}>
      <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px]" style={{ animation: "fade-in .2s" }} onClick={step === "processing" ? undefined : onClose} />
      <div className="relative max-h-[94dvh] w-full overflow-y-auto rounded-t-[28px] bg-surface shadow-2xl sm:max-w-md sm:rounded-[28px]" style={{ animation: "sheet-up .28s cubic-bezier(.2,.8,.2,1)" }}>
        <div className="flex items-center gap-2 border-b border-line px-5 py-3.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-accent-fg"><ShieldCheck size={15} /></span>
          <div className="min-w-0 flex-1"><p className="text-sm font-semibold leading-tight">SandboxPay</p><p className="text-[11px] text-muted">{t("Secure checkout · test mode, no real money")}</p></div>
          {step !== "processing" && <button onClick={onClose} aria-label={t("Close payment")} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-user"><X size={18} /></button>}
        </div>

        <div className="p-5 pb-[max(env(safe-area-inset-bottom),1.25rem)]">
          <div className="rounded-2xl bg-user/70 p-4">
            <p className="text-xs text-muted">{t("Paying {payee}", { payee })}</p>
            <p className="font-display text-3xl font-semibold tabular-nums">{rm(amount)}</p>
            <p className="text-xs text-muted">{title}</p>
          </div>

          {step === "method" && (
            <div className="tab-in">
              <ul className="mt-4 space-y-2">
                {lines.map((l) => <li key={l.label} className="flex justify-between text-xs text-muted"><span>{l.label}</span><span className="tabular-nums">{l.value}</span></li>)}
              </ul>
              <p className="mb-2 mt-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">{t("Pay with")}</p>
              <div className="space-y-2">
                {list.map((m) => (
                  <button key={m.id} onClick={() => { setChoice({ kind: "saved", id: m.id }); setErr(""); }} aria-pressed={sel.kind === "saved" && sel.id === m.id} className={`${row} ${sel.kind === "saved" && sel.id === m.id ? "border-accent bg-accent-soft" : "border-line"}`}>
                    {m.type === "card" ? <CreditCard size={18} /> : m.type === "fpx" ? <Landmark size={18} /> : <Smartphone size={18} />}
                    <span className="flex-1">{m.label}{m.exp && <span className="ml-2 text-xs text-muted">{t("exp {exp}", { exp: m.exp })}</span>}</span>{m.isDefault && <span className="rounded-full bg-user px-2 py-0.5 text-[11px] text-muted">{t("Default")}</span>}
                  </button>
                ))}
                <button onClick={() => { setChoice({ kind: "card" }); setErr(""); }} aria-pressed={sel.kind === "card"} className={`${row} ${sel.kind === "card" ? "border-accent bg-accent-soft" : "border-line"}`}><CreditCard size={18} />{t("New credit or debit card")}</button>
                <button onClick={() => { setChoice({ kind: "fpx", bank: BANKS[0] }); setErr(""); }} aria-pressed={sel.kind === "fpx"} className={`${row} ${sel.kind === "fpx" ? "border-accent bg-accent-soft" : "border-line"}`}><Landmark size={18} />{t("Online banking (FPX)")}</button>
                <button onClick={() => { setChoice({ kind: "ewallet", wallet: WALLETS[0] }); setErr(""); }} aria-pressed={sel.kind === "ewallet"} className={`${row} ${sel.kind === "ewallet" ? "border-accent bg-accent-soft" : "border-line"}`}><Smartphone size={18} />{t("E-wallet")}</button>
              </div>
              {sel.kind === "card" && (
                <div className="tab-in mt-3 space-y-2.5">
                  <input className={FIELD} inputMode="numeric" autoComplete="cc-number" placeholder={t("Card number")} aria-label={t("Card number")} value={fmtNum(num)} onChange={(e) => setNum(e.target.value)} />
                  <input className={FIELD} autoComplete="cc-name" placeholder={t("Name on card")} aria-label={t("Name on card")} value={name} onChange={(e) => setName(e.target.value)} />
                  <div className="grid grid-cols-2 gap-2.5">
                    <input className={FIELD} inputMode="numeric" autoComplete="cc-exp" placeholder={t("MM/YY")} aria-label={t("Expiry")} value={exp} onChange={(e) => setExp(fmtExp(e.target.value))} />
                    <input className={FIELD} inputMode="numeric" autoComplete="cc-csc" placeholder={t("CVC")} aria-label={t("Security code")} type="password" maxLength={4} value={cvc} onChange={(e) => setCvc(e.target.value.replace(/\D/g, ""))} />
                  </div>
                  <label className="flex items-center gap-2.5 text-sm"><input type="checkbox" checked={save} onChange={(e) => setSave(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />{t("Save this card for next time (brand and last 4 digits only)")}</label>
                  <p className="rounded-xl bg-user px-3 py-2 text-[11px] leading-relaxed text-muted">{t("Test cards: 4242 4242 4242 4242 succeeds · 4000 0000 0000 0002 is declined. Any future expiry and CVC.").split(/(\d{4} \d{4} \d{4} \d{4})/).map((p, i) => (i % 2 ? <b key={i}>{p}</b> : p))}</p>
                </div>
              )}
              {sel.kind === "fpx" && <select aria-label={t("Choose your bank")} value={sel.bank} onChange={(e) => setChoice({ kind: "fpx", bank: e.target.value })} className={`${FIELD} mt-3`}>{BANKS.map((b) => <option key={b}>{b}</option>)}</select>}
              {sel.kind === "ewallet" && <select aria-label={t("Choose your wallet")} value={sel.wallet} onChange={(e) => setChoice({ kind: "ewallet", wallet: e.target.value })} className={`${FIELD} mt-3`}>{WALLETS.map((b) => <option key={b}>{b}</option>)}</select>}
              {err && <p role="alert" className="mt-3 text-sm text-bad">{t(err)}</p>}
              <button onClick={toAuth} className="mt-4 w-full rounded-2xl bg-accent py-3.5 text-base font-semibold text-accent-fg shadow-sm hover:opacity-90">{t("Pay {amount}", { amount: rm(amount) })}</button>
              <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-muted"><Lock size={11} />{t("Payments are encrypted. MyLawKaki never sees or stores your full card number.")}</p>
            </div>
          )}

          {step === "auth" && (
            <div className="tab-in mt-4">
              {cardLike ? (
                <>
                  <p className="text-sm font-semibold">{t("Verify with your bank (3-D Secure)")}</p>
                  <p className="mt-1 text-sm text-muted">{t("Enter the 6-digit code sent to your phone ending 4821. Demo code: 123456.").split(/(123456)/).map((p, i) => (i % 2 ? <b key={i}>{p}</b> : p))}</p>
                  <input className={`${FIELD} mt-3 text-center text-2xl tracking-[0.5em]`} inputMode="numeric" maxLength={6} aria-label={t("One-time code")} autoFocus value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} />
                </>
              ) : sel.kind === "ewallet" ? (
                <>
                  <p className="text-sm font-semibold">{t("Approve in {wallet}", { wallet: sel.wallet })}</p>
                  <p className="mt-1 text-sm text-muted">{t("A request for {amount} was sent to your wallet app. In the demo, tap approve below.", { amount: rm(amount) })}</p>
                </>
              ) : (
                <>
                  <div className="rounded-2xl border border-line p-4"><p className="text-xs text-muted">{t("You are being redirected to")}</p><p className="font-display text-xl font-semibold">{sel.kind === "fpx" ? sel.bank : t("Your bank")}</p><p className="mt-2 text-sm text-muted">{t("Log in and confirm the transfer of {amount} to MyLawKaki Sdn Bhd (demo).", { amount: rm(amount) })}</p></div>
                </>
              )}
              {err && <p role="alert" className="mt-3 text-sm text-bad">{err}</p>}
              <div className="mt-4 flex gap-2"><button onClick={() => { setStep("method"); setErr(""); }} className="rounded-2xl border border-line px-5 py-3 text-sm font-medium">{t("Back")}</button><button onClick={confirmAuth} className="flex-1 rounded-2xl bg-accent py-3 text-base font-semibold text-accent-fg">{t(cardLike ? "Confirm" : sel.kind === "ewallet" ? "Approve payment" : "Log in and approve")}</button></div>
            </div>
          )}

          {step === "processing" && (
            <div className="tab-in py-8 text-center">
              <span className="mx-auto block h-12 w-12 rounded-full border-4 border-user border-t-accent" style={{ animation: "spin 0.8s linear infinite" }} />
              <p className="mt-4 font-semibold">{t("Processing your payment…")}</p>
              <ul className="mx-auto mt-3 max-w-[16rem] space-y-1.5 text-left text-sm">
                {STEPS.map((s, i) => <li key={s} className={`flex items-center gap-2 ${i <= tick ? "" : "opacity-30"}`}>{i < tick ? <Check size={15} className="text-accent" /> : <span className="h-3.5 w-3.5 rounded-full border border-line" />}{t(s)}</li>)}
              </ul>
              <p className="mt-3 text-xs text-muted">{t("Please do not close this window.")}</p>
            </div>
          )}

          {step === "done" && result && (
            <div className="tab-in py-6 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accent text-accent-fg" style={{ animation: "pop .5s both" }}><Check size={28} strokeWidth={3} /></span>
              <p className="mt-3 font-display text-2xl font-semibold">{t("Payment successful")}</p>
              <dl className="mx-auto mt-4 max-w-xs space-y-1.5 text-left text-sm">
                {[["Amount", rm(result.amount)], ["Method", result.method], ["Reference", result.ref], ["Receipt", result.receipt]].map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-muted">{t(k)}</dt><dd className="text-right font-medium">{v}</dd></div>)}
              </dl>
              <button onClick={() => onSuccess(result)} className="mt-5 w-full rounded-2xl bg-accent py-3.5 text-base font-semibold text-accent-fg">{t("Done")}</button>
            </div>
          )}

          {step === "failed" && (
            <div className="tab-in py-6 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-bad-soft text-bad"><X size={28} /></span>
              <p className="mt-3 font-display text-2xl font-semibold">{t("Payment failed")}</p>
              <p className="mx-auto mt-1 max-w-xs text-sm text-muted">{t(why)}</p>
              <button onClick={() => { setStep("method"); setChoice(null); setNum(""); }} className="mt-5 w-full rounded-2xl bg-accent py-3.5 text-base font-semibold text-accent-fg">{t("Try another method")}</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
