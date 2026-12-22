"use client";

import { pairedUser, pairedWrite, pairedRead } from "./paired";
import { isFunded } from "./appointments";
import { useAuth } from "./auth";
import { useStored, type Consult } from "./store";

/**
 * Payments for the prototype. A pretend gateway ("SandboxPay") stands in for a real one such as
 * Stripe, Billplz or Curlec. Only the brand, last four digits and expiry of a card are kept, never the
 * full number or the CVC, which is also how a real integration works (the gateway holds the card).
 */
export type Method = { id: string; type: "card" | "fpx" | "ewallet"; label: string; brand?: string; last4?: string; exp?: string; isDefault?: boolean };
export type Invoice = { id: string; email: string; desc: string; amount: number; at: number; ref: string; receipt: string; method: string; status: "paid" | "refunded" };
export const BANKS = ["Maybank2u", "CIMB Clicks", "Public Bank", "RHB Now", "Hong Leong Connect", "AmBank", "Bank Islam", "BSN"];
export const WALLETS = ["Touch 'n Go eWallet", "GrabPay", "Boost", "ShopeePay"];
export const HOLD_DAYS = 2; // time before completed fees are eligible for settlement

export const rm = (n: number) => `RM ${n.toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const ref = (p = "SBX") => `${p}-${Math.random().toString(36).slice(2, 6).toUpperCase()}${Date.now().toString(36).slice(-4).toUpperCase()}`;
export const receiptNo = () => `RC-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9000) + 1000)}`;

export function luhn(num: string) {
  const d = num.replace(/\D/g, "");
  if (d.length < 13) return false;
  let sum = 0;
  d.split("").reverse().forEach((c, i) => { let n = +c; if (i % 2) { n *= 2; if (n > 9) n -= 9; } sum += n; });
  return sum % 10 === 0;
}
export const brandOf = (num: string) => { const d = num.replace(/\D/g, ""); return /^4/.test(d) ? "Visa" : /^(5[1-5]|2[2-7])/.test(d) ? "Mastercard" : /^3[47]/.test(d) ? "Amex" : "Card"; };

export function useMethods() {
  const { user } = useAuth();
  const who = user?.email ?? "guest";
  const [all, setAll] = useStored<Record<string, Method[]>>("mlk-methods", {});
  const list = all[who] ?? [];
  const set = (fn: (m: Method[]) => Method[]) => setAll((a) => ({ ...a, [who]: fn(a[who] ?? []) }));
  return {
    list,
    add: (m: Method) => set((l) => [...l.map((x) => ({ ...x, isDefault: m.isDefault ? false : x.isDefault })), { ...m, isDefault: m.isDefault || l.length === 0 }]),
    remove: (id: string) => set((l) => { const n = l.filter((x) => x.id !== id); if (n.length && !n.some((x) => x.isDefault)) n[0] = { ...n[0], isDefault: true }; return n; }),
    makeDefault: (id: string) => set((l) => l.map((x) => ({ ...x, isDefault: x.id === id }))),
  };
}

export function addInvoice(i: Omit<Invoice, "id">) {
  try {
    if(pairedUser()){
      pairedWrite("mlk-invoices",[{ ...i,id:crypto.randomUUID() },...((pairedRead("mlk-invoices")??[]) as Invoice[])]);
      window.dispatchEvent(new Event("mlk:mlk-invoices"));
      return;
    }
    const list: Invoice[] = JSON.parse(localStorage.getItem("mlk-invoices") ?? "[]");
    localStorage.setItem("mlk-invoices", JSON.stringify([{ ...i, id: `inv${Date.now()}` }, ...list]));
    window.dispatchEvent(new Event("mlk:mlk-invoices"));
  } catch {}
}

export type BillingRow = { id: string; at: number; desc: string; amount: number; method: string; ref: string; receipt: string; status: "paid" | "refunded" | "disputed"; kind: "plan" | "consult" };

export const PAYMENT_STATUS: Record<BillingRow["status"], string> = { paid: "Paid", refunded: "Refunded", disputed: "Disputed" };

/** Everything the signed-in user has paid: consultations and plan subscriptions. */
export function useBilling(lawyerName: (id: string) => string): BillingRow[] {
  const { user } = useAuth();
  const [consults] = useStored<Consult[]>("mlk-consults", []);
  const [invoices] = useStored<Invoice[]>("mlk-invoices", []);
  const mail = user?.email ?? "";
  const a: BillingRow[] = consults
    .filter((c) => c.payment && c.payment.amount > 0 && c.client?.email === mail)
    .map((c) => ({ id: c.id, at: c.payment!.at, desc: `Consultation with ${lawyerName(c.lawyerId)}`, amount: c.payment!.amount, method: c.payment!.method, ref: c.payment!.ref, receipt: c.payment!.receipt, status: c.payment!.status, kind: "consult" }));
  const b: BillingRow[] = invoices.filter((i) => i.email === mail).map((i) => ({ id: i.id, at: i.at, desc: i.desc, amount: i.amount, method: i.method, ref: i.ref, receipt: i.receipt, status: i.status, kind: "plan" }));
  return [...a, ...b].sort((x, y) => y.at - x.at);
}

/** Shows demo settlement status from completed, funded consultations. */
export function settlementTotals(list: Consult[], now: number) {
  const done = list.filter((c) => c.status === "done" && isFunded(c) &&
    (c.applicationMode !== "summary_first" || c.approached));
  const canRelease = (c: Consult) => c.completedAt !== undefined && now - c.completedAt >= HOLD_DAYS * 864e5;
  const eligible = done.filter(canRelease).reduce((a, c) => a + c.fee, 0);
  const held = list.filter((c) => (c.status === "accepted" || c.status === "pending") &&
    c.paidWith === "money" && isFunded(c)).reduce((a, c) => a + c.fee, 0) +
    done.filter((c) => !canRelease(c)).reduce((a, c) => a + c.fee, 0);
  return { eligible, held };
}
